using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using BuzzUp.Application;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using BuzzUp.Infrastructure.Email;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace BuzzUp.Tests;

public sealed partial class ApiTests : IAsyncLifetime
{
    private readonly string database = "buzzup_test_" + Guid.NewGuid().ToString("N");
    private readonly string mail = Path.Combine(Path.GetTempPath(), "buzzup-tests", Guid.NewGuid().ToString("N"));
    private Factory factory = null!;
    private HttpClient client = null!;
    private string Admin => Environment.GetEnvironmentVariable("BUZZUP_TEST_CONNECTION") ?? "Host=127.0.0.1;Port=54329;Database=postgres;Username=buzzup;Password=buzzup_local_only";
    public async Task InitializeAsync()
    {
        await using var c = new NpgsqlConnection(Admin); await c.OpenAsync();
        await using (var command = new NpgsqlCommand($"CREATE DATABASE \"{database}\"", c)) await command.ExecuteNonQueryAsync();
        var connection = new NpgsqlConnectionStringBuilder(Admin) { Database = database }.ConnectionString;
        factory = new Factory(connection, mail); client = NewClient();
        await using var scope = factory.Services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>().Database.MigrateAsync();
    }
    public async Task DisposeAsync()
    {
        client.Dispose(); await factory.DisposeAsync(); NpgsqlConnection.ClearAllPools();
        await using var c = new NpgsqlConnection(Admin); await c.OpenAsync();
        await using var command = new NpgsqlCommand($"DROP DATABASE IF EXISTS \"{database}\" WITH (FORCE)", c); await command.ExecuteNonQueryAsync();
    }
    private RegistrationAgreements AcceptedAgreements()=>new(factory.Services.GetRequiredService<ILegalPolicy>().Version,true,true,true,true);
    private HttpClient NewClient() => factory.CreateClient(new() { BaseAddress = new Uri("http://localhost"), AllowAutoRedirect = false, HandleCookies = true });
    private static async Task<HttpResponseMessage> Write(HttpClient c, HttpMethod method, string path, object? body = null)
    {
        var csrf = await c.GetFromJsonAsync<JsonElement>("/api/v1/security/csrf");
        using var request = new HttpRequestMessage(method, "/api/v1" + path);
        request.Headers.Add("X-CSRF-TOKEN", csrf.GetProperty("token").GetString());
        if (body is not null) request.Content = JsonContent.Create(body);
        return await c.SendAsync(request);
    }
    private async Task<(MyAccount Account, RegisterRequest Registration)> Register(HttpClient c, bool confirm = true, string locale = "es")
    {
        var key = "test" + Guid.NewGuid().ToString("N")[..10];
        var r = new RegisterRequest(key + "@example.invalid", "a private test passphrase 42", key, "PrivateFirst", "PrivateLast", new(1992, 2, 1), true, locale, AcceptedAgreements());
        var registered = await Write(c, HttpMethod.Post, "/auth/register", r);
        Assert.Equal(HttpStatusCode.Accepted, registered.StatusCode);
        var file = Directory.GetFiles(mail).Select(File.ReadAllText).Select(x => JsonDocument.Parse(x)).Single(x => x.RootElement.GetProperty("to").GetString() == r.Email);
        var uri = new Uri(file.RootElement.GetProperty("verificationUrl").GetString()!);
        var qs = LinkValues(uri);
        var accountId = Guid.Parse(qs["accountId"]!);
        if (confirm)
        {
            Assert.Equal(HttpStatusCode.NoContent, (await Write(c, HttpMethod.Post, "/auth/confirm-email", new ConfirmEmailRequest(accountId, qs["code"]!, r.Password))).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, (await Write(c, HttpMethod.Post, "/auth/login", new LoginRequest(r.Email, r.Password))).StatusCode);
            return ((await c.GetFromJsonAsync<MyAccount>("/api/v1/me"))!, r);
        }
        return (new(accountId, r.Username, r.FirstName, r.LastName, r.BirthDate, r.Email, "", false), r);
    }
    // Account links keep their secret in the fragment, which browsers never send to a server.
    private static Dictionary<string, Microsoft.Extensions.Primitives.StringValues> LinkValues(Uri link) => QueryHelpers.ParseQuery(link.Query.TrimStart('?') + "&" + link.Fragment.TrimStart('#'));
    private static CreatePostRequest Post(string text, BuzzUp.Domain.Publishing.PostAudience audience = BuzzUp.Domain.Publishing.PostAudience.Public) => new(Guid.NewGuid(), text, "general", audience);

    [Fact] public async Task Public_projection_omits_private_identity_and_updates_when_visibility_changes()
    {
        var (me, _) = await Register(client); using var guest = NewClient();
        var publicJson = await guest.GetStringAsync("/api/v1/profiles/" + me.Username);
        Assert.DoesNotContain("PrivateFirst", publicJson); Assert.DoesNotContain(me.Email, publicJson); Assert.DoesNotContain("birthDate", publicJson);
        var update = await Write(client, HttpMethod.Put, "/me/profile", new { bio = "Test bio", showRealName = true, firstName = "EditedName", lastName = "Person" });
        Assert.Equal(HttpStatusCode.NoContent, update.StatusCode);
        Assert.Contains("EditedName", await guest.GetStringAsync("/api/v1/profiles/" + me.Username));
        await Write(client, HttpMethod.Put, "/me/profile", new { bio = "Test bio", showRealName = false });
        Assert.DoesNotContain("EditedName", await guest.GetStringAsync("/api/v1/profiles/" + me.Username));
    }
    [Fact] public async Task Publishing_is_idempotent_even_with_concurrent_requests()
    {
        await Register(client); var request = Post("Idempotent synthetic content");
        var responses = await Task.WhenAll(Write(client, HttpMethod.Post, "/posts", request), Write(client, HttpMethod.Post, "/posts", request));
        foreach (var response in responses) Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var a = await responses[0].Content.ReadFromJsonAsync<PostView>(); var b = await responses[1].Content.ReadFromJsonAsync<PostView>(); Assert.Equal(a!.Id, b!.Id);
        var conflict = await Write(client, HttpMethod.Post, "/posts", request with { Body = "Different content" }); Assert.Equal(HttpStatusCode.Conflict, conflict.StatusCode);
        await using var scope = factory.Services.CreateAsyncScope(); var db = scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>();
        Assert.Equal(1, await db.Posts.CountAsync()); Assert.Equal(1, await db.Outbox.CountAsync(e => e.Type == "PostPublished.v1"));
    }
    [Fact] public async Task Followers_only_posts_require_current_relationship_and_owner_can_withdraw()
    {
        var (author, _) = await Register(client); using var follower = NewClient(); var (reader, _) = await Register(follower);
        var response = await Write(client, HttpMethod.Post, "/posts", Post("Followers only", BuzzUp.Domain.Publishing.PostAudience.Followers));
        var post = (await response.Content.ReadFromJsonAsync<PostView>())!;
        Assert.Equal(HttpStatusCode.NotFound, (await follower.GetAsync($"/api/v1/posts/{post.Id}")).StatusCode);
        await Write(follower, HttpMethod.Put, $"/relationships/{author.Id}/follow", new { value = true });
        Assert.Equal(HttpStatusCode.OK, (await follower.GetAsync($"/api/v1/posts/{post.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await Write(follower, HttpMethod.Delete, $"/posts/{post.Id}")).StatusCode);
        await Write(follower, HttpMethod.Put, $"/relationships/{author.Id}/follow", new { value = false });
        Assert.Equal(HttpStatusCode.NotFound, (await follower.GetAsync($"/api/v1/posts/{post.Id}")).StatusCode);
        await Write(client, HttpMethod.Delete, $"/posts/{post.Id}");
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync($"/api/v1/posts/{post.Id}")).StatusCode);
        Assert.NotEqual(author.Id, reader.Id);
    }
    [Fact] public async Task Cookie_mutations_require_csrf()
    {
        await Register(client);
        var response = await client.PostAsJsonAsync("/api/v1/posts", Post("Cannot bypass CSRF"));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode); Assert.Contains("csrf_invalid", await response.Content.ReadAsStringAsync());
    }
    [Fact] public async Task Unconfirmed_email_cannot_sign_in()
    {
        var (_, r) = await Register(client, confirm: false);
        var result = await Write(client, HttpMethod.Post, "/auth/login", new LoginRequest(r.Email, r.Password));
        Assert.Equal(HttpStatusCode.BadRequest, result.StatusCode); Assert.Contains("email_confirmation_required", await result.Content.ReadAsStringAsync());
    }
    [Fact] public async Task Restricted_category_cannot_be_published_in_this_increment()
    {
        await Register(client); var request = Post("Non-explicit synthetic fixture") with { Category = BuzzUp.Domain.Publishing.ContentCategory.Explicit };
        var result = await Write(client, HttpMethod.Post, "/posts", request);
        Assert.Equal(HttpStatusCode.BadRequest, result.StatusCode); Assert.Contains("restricted_content_not_enabled", await result.Content.ReadAsStringAsync());
    }
    [Fact] public async Task Likes_saves_and_replies_are_persistent_and_idempotent()
    {
        await Register(client); var created = await Write(client, HttpMethod.Post, "/posts", Post("Interaction fixture")); var p = (await created.Content.ReadFromJsonAsync<PostView>())!;
        await Write(client, HttpMethod.Put, $"/posts/{p.Id}/like", new { value = true }); await Write(client, HttpMethod.Put, $"/posts/{p.Id}/like", new { value = true });
        await Write(client, HttpMethod.Put, $"/posts/{p.Id}/saved", new { value = true });
        Assert.Equal(HttpStatusCode.NoContent, (await Write(client, HttpMethod.Post, $"/posts/{p.Id}/replies", new { body = "A persisted reply" })).StatusCode);
        var fresh = await client.GetFromJsonAsync<PostView>($"/api/v1/posts/{p.Id}"); Assert.Equal(1, fresh!.Likes); Assert.Equal(1, fresh.Replies); Assert.True(fresh.IsSaved);
        var saved = await client.GetFromJsonAsync<FeedPage>("/api/v1/feed?kind=saved"); Assert.Single(saved!.Items);
    }
    [Fact] public async Task Duplicate_registration_preserves_account_and_offers_safe_errors()
    {
        var (account, registration) = await Register(client, confirm: false);
        var nameConflict = await Write(client, HttpMethod.Post, "/auth/register", registration with { Email = "other@example.invalid" });
        Assert.Equal(HttpStatusCode.Conflict, nameConflict.StatusCode);
        Assert.Contains("username_unavailable", await nameConflict.Content.ReadAsStringAsync());
        var emailConflict = await Write(client, HttpMethod.Post, "/auth/register", registration with { Username = registration.Username + "x" });
        // The public answer matches a new registration; only the inbox owner learns that the account exists.
        Assert.Equal(HttpStatusCode.Accepted, emailConflict.StatusCode);
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>();
        Assert.Equal(1, await db.Users.CountAsync(u => u.Email == registration.Email));
        Assert.False((await db.Users.SingleAsync(u => u.Id == account.Id)).EmailConfirmed);
    }
    [Fact] public async Task Resend_has_generic_response_cooldown_and_confirmed_accounts_receive_nothing()
    {
        var (account, registration) = await Register(client, confirm: false);
        var unknown = await Write(client, HttpMethod.Post, "/auth/resend-confirmation", new ResendConfirmationRequest("absent@example.invalid"));
        var known = await Write(client, HttpMethod.Post, "/auth/resend-confirmation", new ResendConfirmationRequest(registration.Email));
        Assert.Equal(HttpStatusCode.Accepted, unknown.StatusCode);
        Assert.Equal(await unknown.Content.ReadAsStringAsync(), await known.Content.ReadAsStringAsync());
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>();
        Assert.Equal(1, await db.Outbox.CountAsync(e => e.SubjectId == account.Id));
        await db.Outbox.Where(e => e.SubjectId == account.Id).ExecuteUpdateAsync(s => s.SetProperty(e => e.CreatedAt, DateTimeOffset.UtcNow.AddMinutes(-2)));
        await Write(client, HttpMethod.Post, "/auth/resend-confirmation", new ResendConfirmationRequest(registration.Email, "en"));
        Assert.Equal(2, await db.Outbox.CountAsync(e => e.SubjectId == account.Id));
        using var message = JsonDocument.Parse(await File.ReadAllTextAsync(Path.Combine(mail, account.Id + ".json")));
        Assert.Equal("Confirm your BuzzUp account", message.RootElement.GetProperty("subject").GetString());
        var query = LinkValues(new Uri(message.RootElement.GetProperty("verificationUrl").GetString()!));
        Assert.Equal(HttpStatusCode.NoContent, (await Write(client, HttpMethod.Post, "/auth/confirm-email", new ConfirmEmailRequest(account.Id, query["code"]!, "a private test passphrase 42"))).StatusCode);
        await db.Outbox.Where(e => e.SubjectId == account.Id).ExecuteUpdateAsync(s => s.SetProperty(e => e.CreatedAt, DateTimeOffset.UtcNow.AddMinutes(-2)));
        await Write(client, HttpMethod.Post, "/auth/resend-confirmation", new ResendConfirmationRequest(registration.Email));
        Assert.Equal(2, await db.Outbox.CountAsync(e => e.SubjectId == account.Id));
    }
    [Fact] public async Task Failed_delivery_keeps_account_and_queue_then_retry_is_locked_and_scrubs_payload()
    {
        var sender = new ControlledEmailSender();
        await using var app = factory.WithWebHostBuilder(b => b.ConfigureServices(services => {
            services.RemoveAll<IVerificationEmailSender>(); services.AddSingleton<IVerificationEmailSender>(sender);
        }));
        using var c = app.CreateClient(new() { BaseAddress = new Uri("http://localhost"), HandleCookies = true });
        var email = "delivery" + Guid.NewGuid().ToString("N")[..10] + "@example.invalid";
        var r = new RegisterRequest(email, "a private test passphrase 42", "delivery" + Guid.NewGuid().ToString("N")[..10], "Queue", "Fixture", new(1990, 1, 1), true, "es", AcceptedAgreements());
        Assert.Equal(HttpStatusCode.Accepted, (await Write(c, HttpMethod.Post, "/auth/register", r)).StatusCode);
        await using var first = app.Services.CreateAsyncScope();
        var db = first.ServiceProvider.GetRequiredService<BuzzUpDbContext>();
        Assert.Equal(1, await db.Users.CountAsync(u => u.Email == email));
        var entry = await db.Outbox.SingleAsync(e => e.Type == VerificationEmailDispatcher.EventType);
        Assert.Null(entry.CompletedAt); Assert.Equal(1, entry.Attempts); Assert.Contains(email, entry.Payload);
        Assert.True(entry.AvailableAt > DateTimeOffset.UtcNow);
        entry.AvailableAt = DateTimeOffset.UtcNow.AddSeconds(-1); await db.SaveChangesAsync();
        sender.Fail = false;
        var delivery = first.ServiceProvider.GetRequiredService<VerificationEmailDispatcher>().DispatchNextAsync(CancellationToken.None);
        await sender.Started.Task.WaitAsync(TimeSpan.FromSeconds(5));
        await using var second = app.Services.CreateAsyncScope();
        Assert.False(await second.ServiceProvider.GetRequiredService<VerificationEmailDispatcher>().DispatchNextAsync(CancellationToken.None));
        sender.Release.TrySetResult(); Assert.True(await delivery);
        await db.Entry(entry).ReloadAsync();
        Assert.NotNull(entry.CompletedAt); Assert.Equal("", entry.Payload); Assert.Equal(2, entry.Attempts);
        Assert.Equal(2, sender.Calls);
    }
    [Fact] public async Task Expired_confirmation_payload_is_scrubbed_even_after_retries_are_exhausted()
    {
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>();
        var entry = new OutboxEntry { Type = VerificationEmailDispatcher.EventType, CreatedAt = DateTimeOffset.UtcNow.AddHours(-25),
            AvailableAt = DateTimeOffset.UtcNow.AddHours(1), Attempts = 6, Payload = "Expired synthetic confirmation data" };
        db.Outbox.Add(entry); await db.SaveChangesAsync();
        Assert.False(await scope.ServiceProvider.GetRequiredService<VerificationEmailDispatcher>().DispatchNextAsync(CancellationToken.None));
        await db.Entry(entry).ReloadAsync();
        Assert.Equal("", entry.Payload); Assert.NotNull(entry.CompletedAt);
    }
    private sealed class ControlledEmailSender : IVerificationEmailSender
    {
        public bool Fail { get; set; } = true;
        public int Calls { get; private set; }
        public TaskCompletionSource Started { get; } = new(TaskCreationOptions.RunContinuationsAsynchronously);
        public TaskCompletionSource Release { get; } = new(TaskCreationOptions.RunContinuationsAsynchronously);
        public async Task SendAsync(VerificationEmail message, CancellationToken ct)
        {
            Calls++;
            if (Fail) throw new IOException("Synthetic provider failure");
            Started.TrySetResult(); await Release.Task.WaitAsync(ct);
        }
    }
    private sealed class Factory(string connection, string outbox) : WebApplicationFactory<Program>
    {
        protected override void ConfigureWebHost(IWebHostBuilder b) => b.UseEnvironment("Testing")
            .UseSetting("ConnectionStrings:BuzzUp", connection).UseSetting("Development:MailOutbox", outbox)
            .UseSetting("Development:InitializeDatabase", "false").UseSetting("Email:Provider", "Local").UseSetting("Media:Root",Path.Combine(outbox,"media"))
            // Limits have their own tests; the others share one address and need room.
            .UseSetting("RateLimits:Factor", "100").UseSetting("Discovery:CacheSeconds", "0");
    }
}
