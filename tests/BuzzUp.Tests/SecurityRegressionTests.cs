using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using BuzzUp.Application;
using BuzzUp.Domain.Publishing;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.Routing;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
namespace BuzzUp.Tests;
// Regression tests for the security audit. S-numbers refer to its findings.
public sealed partial class ApiTests
{
    private static async Task<string> Code(HttpResponseMessage r) => (int)r.StatusCode + ":" + (await r.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("code").GetString();
    private async Task SetStatus(Guid id, string status) { await using var s = factory.Services.CreateAsyncScope(); await s.ServiceProvider.GetRequiredService<BuzzUpDbContext>().Users.Where(u => u.Id == id).ExecuteUpdateAsync(x => x.SetProperty(u => u.Status, status)); }
    private string ConfirmationCode(string email) => LinkValues(new Uri(Directory.GetFiles(mail).Select(File.ReadAllText).Select(x => JsonDocument.Parse(x)).Single(x => x.RootElement.GetProperty("to").GetString() == email).RootElement.GetProperty("verificationUrl").GetString()!))["code"]!;
    private const string Wrong = "synthetic incorrect passphrase";

    [Fact] public async Task Sec_Another_account_cannot_change_or_read_private_objects()
    {
        await Register(client); using var other = NewClient(); await Register(other);
        var media = (await (await Upload(client, SyntheticPng())).Content.ReadFromJsonAsync<MediaView>())!;
        var draft = (await (await Upload(client, SyntheticPng())).Content.ReadFromJsonAsync<MediaView>())!;
        var post = (await (await Write(client, HttpMethod.Post, "/posts", Post("Owner content") with { MediaIds = [media.Id] })).Content.ReadFromJsonAsync<PostView>())!;
        var secret = (await (await Write(client, HttpMethod.Post, "/posts", Post("Followers content", PostAudience.Followers))).Content.ReadFromJsonAsync<PostView>())!;
        await Write(client, HttpMethod.Post, $"/posts/{post.Id}/comments", new CreateComment(Guid.NewGuid(), "Owner comment"));
        var comment = (await client.GetFromJsonAsync<CommentPage>($"/api/v1/posts/{post.Id}/comments"))!.Items.Single();
        Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync($"/api/v1/media/{draft.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync($"/api/v1/media/{draft.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync($"/api/v1/media/{media.Id}?download=true")).StatusCode);
        // Other account first, then the same body from the owner: the control proves each request is valid.
        var stolen = Post("Reuse") with { MediaIds = [draft.Id] };
        var attempts = new (string Name, HttpMethod Method, string Path, object? Body)[] {
            ("attach", HttpMethod.Post, "/posts", stolen),
            ("describe", HttpMethod.Put, $"/media/{media.Id}/description", new { alt = "changed" }),
            ("comment", HttpMethod.Put, $"/comments/{comment.Id}", new { body = "changed", revision = comment.Revision }),
            ("private-like", HttpMethod.Put, $"/posts/{secret.Id}/like", new { value = true }),
            ("private-save", HttpMethod.Put, $"/posts/{secret.Id}/saved", new { value = true }),
            ("private-comment", HttpMethod.Post, $"/posts/{secret.Id}/comments", new CreateComment(Guid.NewGuid(), "x")),
            ("edit", HttpMethod.Put, $"/posts/{post.Id}", new EditPostRequest(Guid.NewGuid(), post.Revision + 1, "changed", "general", PostAudience.Public, [media.Id])),
            ("downloads", HttpMethod.Put, $"/posts/{post.Id}/downloads", new { value = true }),
            ("delete-comment", HttpMethod.Delete, $"/comments/{comment.Id}", null),
            ("delete", HttpMethod.Delete, $"/posts/{post.Id}", null) };
        var bad = new List<string>();
        foreach (var a in attempts) {
            using var denied = await Write(other, a.Method, a.Path, a.Body); if (denied.IsSuccessStatusCode) bad.Add("allowed " + a.Name);
            using var control = await Write(client, a.Method, a.Path, a.Body); if (!control.IsSuccessStatusCode) bad.Add($"control {a.Name} {(int)control.StatusCode}");
        }
        Assert.Empty(bad);
    }
    [Fact] public async Task Sec_Anonymous_writes_are_rejected_except_for_account_access()
    {
        _ = factory.Services; var bad = new List<string>(); var seen = 0;
        foreach (var e in factory.Services.GetRequiredService<EndpointDataSource>().Endpoints.OfType<RouteEndpoint>())
            foreach (var m in (e.Metadata.GetMetadata<HttpMethodMetadata>()?.HttpMethods ?? []).Where(m => m != "GET")) {
                var path = e.RoutePattern.RawText!; if (path.StartsWith("/api/v1/auth/") && path != "/api/v1/auth/logout") continue; seen++;
                using var r = await Write(client, new(m), path["/api/v1".Length..].Replace("{id:guid}", Guid.NewGuid().ToString()).Replace("{id}", "x"), new { });
                if (r.StatusCode != HttpStatusCode.Unauthorized) bad.Add($"{m} {path} {(int)r.StatusCode}");
            }
        Assert.True(seen > 20); Assert.Empty(bad);
    }
    [Fact] public async Task Sec_Privileged_fields_in_the_body_are_ignored()
    {
        var (me, _) = await Register(client);
        using var r = await Write(client, HttpMethod.Put, "/me/profile", new { bio = "bound", showRealName = false, role = "admin", status = "staff", email = "x@example.invalid", emailVerified = false, id = Guid.NewGuid(), username = "changed" });
        Assert.Equal(HttpStatusCode.NoContent, r.StatusCode); var after = (await client.GetFromJsonAsync<MyAccount>("/api/v1/me"))!;
        Assert.Equal("bound", after.Bio); Assert.Equal((me.Id, me.Username, me.Email, "member", "active", true), (after.Id, after.Username, after.Email, after.Role, after.Status, after.EmailVerified));
    }
    [Fact] public async Task Sec_Concurrent_relations_and_attachments_stay_unique()
    {
        await Register(client); using var other = NewClient(); await Register(other);
        for (var trial = 0; trial < 3; trial++) {
            var post = (await (await Write(client, HttpMethod.Post, "/posts", Post("Race " + trial))).Content.ReadFromJsonAsync<PostView>())!;
            await Task.WhenAll(Enumerable.Range(0, 8).Select(_ => Write(other, HttpMethod.Put, $"/posts/{post.Id}/like", new { value = true })));
            Assert.Equal(1, (await client.GetFromJsonAsync<PostView>($"/api/v1/posts/{post.Id}"))!.Likes);
            var media = (await (await Upload(client, SyntheticPng())).Content.ReadFromJsonAsync<MediaView>())!;
            await Task.WhenAll(Enumerable.Range(0, 6).Select(_ => Write(client, HttpMethod.Post, "/posts", Post("Attach") with { MediaIds = [media.Id] })));
            await using var s = factory.Services.CreateAsyncScope(); Assert.Equal(1, await s.ServiceProvider.GetRequiredService<BuzzUpDbContext>().PostAttachments.CountAsync(a => a.MediaId == media.Id));
        }
    }
    [Fact] public async Task S02_Suspended_account_cannot_sign_in()
    { var (me, r) = await Register(client); await SetStatus(me.Id, "suspended"); using var c = NewClient(); using var l = await Write(c, HttpMethod.Post, "/auth/login", new LoginRequest(r.Email, r.Password)); Assert.False(l.IsSuccessStatusCode); }
    [Fact] public async Task S02_Suspended_account_cannot_publish_with_an_open_session()
    { var (me, _) = await Register(client); await SetStatus(me.Id, "suspended"); using var p = await Write(client, HttpMethod.Post, "/posts", Post("Synthetic")); Assert.False(p.IsSuccessStatusCode); }
    [Fact] public async Task S02_Suspended_account_content_is_hidden()
    { var (me, _) = await Register(client); var p = (await (await Write(client, HttpMethod.Post, "/posts", Post("Synthetic"))).Content.ReadFromJsonAsync<PostView>())!; using var guest = NewClient(); Assert.Equal(HttpStatusCode.OK, (await guest.GetAsync($"/api/v1/posts/{p.Id}")).StatusCode); await SetStatus(me.Id, "suspended"); Assert.Equal(HttpStatusCode.NotFound, (await guest.GetAsync($"/api/v1/posts/{p.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await guest.GetAsync($"/api/v1/profiles/{me.Username}")).StatusCode); Assert.DoesNotContain(me.Username, await guest.GetStringAsync("/api/v1/feed")); await SetStatus(me.Id, "active"); Assert.Equal(HttpStatusCode.OK, (await guest.GetAsync($"/api/v1/posts/{p.Id}")).StatusCode); }
    [Fact] public void S05_Every_write_has_a_rate_limit()
    { _ = factory.Services; var missing = factory.Services.GetRequiredService<EndpointDataSource>().Endpoints.OfType<RouteEndpoint>().Where(e => (e.Metadata.GetMetadata<HttpMethodMetadata>()?.HttpMethods ?? []).Any(m => m != "GET") && e.Metadata.GetMetadata<EnableRateLimitingAttribute>() is null).Select(e => e.RoutePattern.RawText).ToArray(); Assert.Empty(missing); }
    [Fact] public async Task S08_Only_the_inbox_owner_keeps_access_to_a_preregistered_account()
    {
        using var first = NewClient(); using var owner = NewClient(); var (p, r) = await Register(first, confirm: false); var code = ConfirmationCode(r.Email); const string chosen = "the owner chose this passphrase";
        using var missing = await Write(owner, HttpMethod.Post, "/auth/confirm-email", new ConfirmEmailRequest(p.Id, code)); Assert.Equal("400:confirmation_password", await Code(missing));
        using var wrong = await Write(owner, HttpMethod.Post, "/auth/confirm-email", new ConfirmEmailRequest(p.Id, code, Wrong)); Assert.Equal("400:confirmation_password", await Code(wrong));
        Assert.Equal(HttpStatusCode.NoContent, (await Write(owner, HttpMethod.Post, "/auth/confirm-email", new ConfirmEmailRequest(p.Id, code, chosen, true))).StatusCode);
        Assert.False((await Write(first, HttpMethod.Post, "/auth/login", new LoginRequest(r.Email, r.Password))).IsSuccessStatusCode);
        Assert.True((await Write(owner, HttpMethod.Post, "/auth/login", new LoginRequest(r.Email, chosen))).IsSuccessStatusCode);
        Assert.False((await Write(owner, HttpMethod.Post, "/auth/confirm-email", new ConfirmEmailRequest(p.Id, code, chosen, true))).IsSuccessStatusCode);
    }
    [Fact] public async Task S09_Login_does_not_reveal_an_unconfirmed_account()
    { var (_, r) = await Register(client, confirm: false); using var a = await Write(client, HttpMethod.Post, "/auth/login", new LoginRequest(r.Email, Wrong)); using var b = await Write(client, HttpMethod.Post, "/auth/login", new LoginRequest("absent@example.invalid", Wrong)); Assert.Equal(await Code(b), await Code(a)); }
    [Fact] public async Task S09_Registration_does_not_reveal_an_existing_email()
    {
        var (me, r) = await Register(client); var name = "aud" + Guid.NewGuid().ToString("N")[..12];
        using var a = await Write(client, HttpMethod.Post, "/auth/register", r with { Username = name }); Assert.Equal(HttpStatusCode.Accepted, a.StatusCode);
        Assert.True(File.Exists(Path.Combine(mail, me.Id + ".registration-attempt.json")));
        // The username must look taken afterwards, exactly as with a real registration.
        using var b = await Write(client, HttpMethod.Post, "/auth/register", r with { Username = name, Email = "someone.else@example.invalid" }); Assert.Equal("409:username_unavailable", await Code(b));
    }
    [Fact] public async Task S10_Third_party_failures_do_not_lock_out_the_owner()
    { var (_, r) = await Register(client); using var o = NewClient(); for (var i = 0; i < 6; i++) (await Write(o, HttpMethod.Post, "/auth/login", new LoginRequest(r.Email, Wrong))).Dispose(); using var c = NewClient(); using var l = await Write(c, HttpMethod.Post, "/auth/login", new LoginRequest(r.Email, r.Password)); Assert.True(l.IsSuccessStatusCode); }
    [Fact] public async Task S16_Copied_cookie_is_useless_after_logout()
    {
        var (_, r) = await Register(client); using var c = NewClient(); using var l = await Write(c, HttpMethod.Post, "/auth/login", new LoginRequest(r.Email, r.Password));
        var cookie = l.Headers.GetValues("Set-Cookie").Single(x => x.StartsWith("buzzup.session=")).Split(';')[0];
        using var copy = factory.CreateClient(new() { BaseAddress = new Uri("http://localhost"), HandleCookies = false }); copy.DefaultRequestHeaders.Add("Cookie", cookie);
        Assert.Equal(HttpStatusCode.OK, (await copy.GetAsync("/api/v1/me")).StatusCode); await Write(c, HttpMethod.Post, "/auth/logout");
        Assert.Equal(HttpStatusCode.Unauthorized, (await copy.GetAsync("/api/v1/me")).StatusCode);
    }
    [Fact] public async Task S17_Description_change_updates_the_post_revision()
    { await Register(client); var m = (await (await Upload(client, SyntheticPng())).Content.ReadFromJsonAsync<MediaView>())!; var p = (await (await Write(client, HttpMethod.Post, "/posts", Post("Image") with { MediaIds = [m.Id] })).Content.ReadFromJsonAsync<PostView>())!; Assert.True((await Write(client, HttpMethod.Put, $"/media/{m.Id}/description", new { alt = "Updated" })).IsSuccessStatusCode); Assert.NotEqual(p.Revision, (await client.GetFromJsonAsync<PostView>($"/api/v1/posts/{p.Id}"))!.Revision); }
}
