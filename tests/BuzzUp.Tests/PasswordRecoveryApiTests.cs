using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using BuzzUp.Application;
using BuzzUp.Infrastructure.Email;
using BuzzUp.Infrastructure.Identity;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace BuzzUp.Tests;

public sealed partial class ApiTests
{
    private async Task<ResetPasswordRequest> RecoveryLink(HttpClient c, MyAccount account)
    {
        Assert.Equal(HttpStatusCode.Accepted, (await Write(c, HttpMethod.Post, "/auth/recover-password", new RecoverPasswordRequest(account.Email))).StatusCode);
        using var file = JsonDocument.Parse(await File.ReadAllTextAsync(Path.Combine(mail, account.Id + ".password-reset.json")));
        var uri = new Uri(file.RootElement.GetProperty("verificationUrl").GetString()!);
        Assert.Equal("/reset-password", uri.AbsolutePath);
        var query = QueryHelpers.ParseQuery(uri.Query);
        return new(account.Id, query["code"]!, "Una contraseña íntima y segura 42");
    }
    [Fact] public async Task Password_recovery_changes_password_once_and_revokes_existing_session()
    {
        var (account, registration) = await Register(client);
        var reset = await RecoveryLink(client, account);
        using var guest = NewClient();
        Assert.Equal(HttpStatusCode.BadRequest, (await Write(guest, HttpMethod.Post, "/auth/reset-password", reset with { Code = "invalid" })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Write(guest, HttpMethod.Post, "/auth/reset-password", reset with { Password = "short" })).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await Write(guest, HttpMethod.Post, "/auth/reset-password", reset)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/v1/me")).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Write(guest, HttpMethod.Post, "/auth/reset-password", reset)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Write(guest, HttpMethod.Post, "/auth/login", new LoginRequest(account.Email, registration.Password))).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await Write(guest, HttpMethod.Post, "/auth/login", new LoginRequest(account.Email, reset.Password))).StatusCode);
    }
    [Fact] public async Task Concurrent_password_resets_consume_the_link_only_once()
    {
        var (account, _) = await Register(client);
        var reset = await RecoveryLink(client, account);
        using var first = NewClient(); using var second = NewClient();
        var results = await Task.WhenAll(Write(first, HttpMethod.Post, "/auth/reset-password", reset), Write(second, HttpMethod.Post, "/auth/reset-password", reset));
        Assert.Single(results, r => r.StatusCode == HttpStatusCode.NoContent);
        Assert.Single(results, r => r.StatusCode == HttpStatusCode.BadRequest);
    }
    [Fact] public async Task Recovery_is_generic_for_unknown_and_unconfirmed_accounts_and_applies_cooldown()
    {
        var (pending, _) = await Register(client, confirm: false);
        var unknown = await Write(client, HttpMethod.Post, "/auth/recover-password", new RecoverPasswordRequest("unknown@example.invalid"));
        var unconfirmed = await Write(client, HttpMethod.Post, "/auth/recover-password", new RecoverPasswordRequest(pending.Email));
        Assert.Equal(HttpStatusCode.Accepted, unknown.StatusCode);
        Assert.Equal(await unknown.Content.ReadAsStringAsync(), await unconfirmed.Content.ReadAsStringAsync());
        Assert.False(File.Exists(Path.Combine(mail, pending.Id + ".password-reset.json")));
        var (account, _) = await Register(client);
        var known = await Write(client, HttpMethod.Post, "/auth/recover-password", new RecoverPasswordRequest(account.Email));
        Assert.Equal(await unknown.Content.ReadAsStringAsync(), await known.Content.ReadAsStringAsync());
        await Write(client, HttpMethod.Post, "/auth/recover-password", new RecoverPasswordRequest(account.Email));
        await using var scope = factory.Services.CreateAsyncScope();
        Assert.Equal(1, await scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>().Outbox.CountAsync(e => e.Type == VerificationEmailDispatcher.PasswordResetEventType));
    }
    [Fact] public async Task Expired_recovery_link_does_not_change_the_password()
    {
        var (account, registration) = await Register(client);
        await using var expiring = factory.WithWebHostBuilder(b => b.ConfigureServices(services => services.Configure<PasswordResetTokenOptions>(o => o.TokenLifespan = TimeSpan.FromTicks(-1))));
        using var c = expiring.CreateClient(new() { BaseAddress = new Uri("http://localhost"), HandleCookies = true });
        var reset = await RecoveryLink(c, account);
        Assert.Equal(HttpStatusCode.BadRequest, (await Write(c, HttpMethod.Post, "/auth/reset-password", reset)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await Write(c, HttpMethod.Post, "/auth/login", new LoginRequest(account.Email, registration.Password))).StatusCode);
    }
    [Fact] public async Task Password_recovery_unlocks_account_after_verified_reset()
    {
        var (account, _) = await Register(client);
        using var guest = NewClient();
        HttpResponseMessage? failed = null;
        for (var i = 0; i < 5; i++) failed = await Write(guest, HttpMethod.Post, "/auth/login", new LoginRequest(account.Email, "wrong password"));
        Assert.Contains("account_locked", await failed!.Content.ReadAsStringAsync());
        var reset = await RecoveryLink(guest, account);
        Assert.Equal(HttpStatusCode.NoContent, (await Write(guest, HttpMethod.Post, "/auth/reset-password", reset)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await Write(guest, HttpMethod.Post, "/auth/login", new LoginRequest(account.Email, reset.Password))).StatusCode);
    }
}
