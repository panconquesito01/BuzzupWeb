using System.Net;
using System.Net.Http.Json;
using BuzzUp.Application;
using BuzzUp.Domain.Common;
using BuzzUp.Domain.Profiles;
using BuzzUp.Domain.Publishing;
using Microsoft.EntityFrameworkCore;
namespace BuzzUp.Tests;

public sealed partial class ApiTests
{
    private async Task<string> EnableTwoFactor(HttpClient c, string password)
    {
        var setup = (await (await Write(c, HttpMethod.Post, "/me/security/authenticator/setup", new SecurityProof(password))).Content.ReadFromJsonAsync<AuthenticatorSetup>())!;
        Assert.Equal(HttpStatusCode.OK, (await Write(c, HttpMethod.Post, "/me/security/authenticator/enable", new SecurityProof(password, Totp(setup.Key)))).StatusCode); return setup.Key;
    }
    [Fact] public async Task S23_An_authenticator_code_signs_in_only_once()
    {
        var (_, r) = await Register(client); var code = Totp(await EnableTwoFactor(client, r.Password)); var clients = Enumerable.Range(0, 3).Select(_ => NewClient()).ToArray();
        foreach (var c in clients) Assert.False((await Write(c, HttpMethod.Post, "/auth/login", new LoginRequest(r.Email, r.Password))).IsSuccessStatusCode);
        var results = await Task.WhenAll(clients.Select(c => Write(c, HttpMethod.Post, "/auth/two-factor", new { code }))); Assert.Single(results, x => x.IsSuccessStatusCode);
    }
    [Fact] public async Task S10_Guessing_is_limited_per_origin_and_a_known_browser_still_enters()
    {
        var (_, r) = await Register(client); await Write(client, HttpMethod.Post, "/auth/logout"); using var stranger = NewClient(); HttpResponseMessage last = null!;
        for (var i = 0; i < 11; i++) last = await Write(stranger, HttpMethod.Post, "/auth/login", new LoginRequest(r.Email, Wrong));
        Assert.Equal("400:login_throttled", await Code(last)); Assert.Equal(HttpStatusCode.NoContent, (await Write(client, HttpMethod.Post, "/auth/login", new LoginRequest(r.Email, r.Password))).StatusCode);
    }
    [Fact] public async Task S02_Suspension_blocks_the_second_factor_step()
    {
        var (me, r) = await Register(client); var key = await EnableTwoFactor(client, r.Password); using var c = NewClient(); await Write(c, HttpMethod.Post, "/auth/login", new LoginRequest(r.Email, r.Password));
        await SetStatus(me.Id, "suspended"); Assert.Equal(HttpStatusCode.BadRequest, (await Write(c, HttpMethod.Post, "/auth/two-factor", new { code = Totp(key) })).StatusCode); Assert.Equal(HttpStatusCode.Unauthorized, (await c.GetAsync("/api/v1/me")).StatusCode);
    }
    [Fact] public async Task S16_Sessions_expire_after_thirty_days_and_others_can_be_closed()
    {
        var (me, r) = await Register(client); using var other = NewClient(); await Write(other, HttpMethod.Post, "/auth/login", new LoginRequest(r.Email, r.Password)); Assert.Equal(HttpStatusCode.OK, (await other.GetAsync("/api/v1/me")).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await Write(client, HttpMethod.Post, "/me/security/sessions/close-others")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await other.GetAsync("/api/v1/me")).StatusCode); Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/v1/me")).StatusCode);
        await Database(db => db.Sessions.Where(s => s.AccountId == me.Id).ExecuteUpdateAsync(s => s.SetProperty(x => x.CreatedAt, DateTimeOffset.UtcNow.AddDays(-31)))); Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/v1/me")).StatusCode);
    }
    [Fact] public async Task S13_Deletion_hides_the_account_can_be_cancelled_and_then_erases_personal_data()
    {
        var (me, r) = await Register(client); using var guest = NewClient(); using var other = NewClient(); await Register(other);
        var post = (await (await Write(client, HttpMethod.Post, "/posts", Post("Personal text"))).Content.ReadFromJsonAsync<PostView>())!;
        var theirs = (await (await Write(other, HttpMethod.Post, "/posts", Post("Other person"))).Content.ReadFromJsonAsync<PostView>())!;
        await Write(client, HttpMethod.Post, $"/posts/{theirs.Id}/comments", new CreateComment(Guid.NewGuid(), "Personal comment")); var parent = (await other.GetFromJsonAsync<CommentPage>($"/api/v1/posts/{theirs.Id}/comments"))!.Items.Single();
        await Write(other, HttpMethod.Post, $"/posts/{theirs.Id}/comments", new CreateComment(Guid.NewGuid(), "Answer", parent.Id));
        Assert.Equal(HttpStatusCode.BadRequest, (await Write(client, HttpMethod.Post, "/me/deletion", new SecurityProof(Wrong))).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await Write(client, HttpMethod.Post, "/me/deletion", new SecurityProof(r.Password))).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/v1/me")).StatusCode); Assert.Equal(HttpStatusCode.NotFound, (await guest.GetAsync($"/api/v1/posts/{post.Id}")).StatusCode);
        await Maintain(); using var pending = await Write(client, HttpMethod.Post, "/auth/login", new LoginRequest(r.Email, r.Password)); Assert.Equal("400:account_deletion_pending", await Code(pending));
        Assert.Equal(HttpStatusCode.NoContent, (await Write(client, HttpMethod.Post, "/auth/login", new LoginRequest(r.Email, r.Password, CancelDeletion: true))).StatusCode); Assert.Equal(HttpStatusCode.OK, (await guest.GetAsync($"/api/v1/posts/{post.Id}")).StatusCode);
        await Write(client, HttpMethod.Post, "/me/deletion", new SecurityProof(r.Password)); await Database(db => db.Users.Where(u => u.Id == me.Id).ExecuteUpdateAsync(s => s.SetProperty(u => u.DeletionRequestedAt, DateTimeOffset.UtcNow.AddDays(-15)))); await Maintain();
        await Database(async db => {
            var u = await db.Users.SingleAsync(x => x.Id == me.Id); var p = await db.Profiles.SingleAsync(x => x.Id == me.Id); Assert.Equal("deleted", u.Status); Assert.Null(u.PasswordHash); Assert.NotEqual(r.Email, u.Email); Assert.Equal("", p.FirstName); Assert.NotEqual(me.Username, p.Username);
            Assert.False(await db.Posts.AnyAsync(x => x.AuthorId == me.Id && x.Body != "")); Assert.False(await db.Replies.AnyAsync(x => x.AuthorId == me.Id && x.Body != "")); });
        var thread = (await other.GetFromJsonAsync<CommentPage>($"/api/v1/posts/{theirs.Id}/comments"))!.Items; Assert.Equal(2, thread.Count); Assert.True(thread[0].Removed); Assert.Equal("", thread[0].Username); Assert.Equal("Answer", thread[1].Body);
        Assert.False((await Write(client, HttpMethod.Post, "/auth/login", new LoginRequest(r.Email, r.Password))).IsSuccessStatusCode); await Register(NewClient());
    }
    [Fact] public async Task Unconfirmed_accounts_disappear_after_a_week_and_are_never_public()
    {
        var (me, _) = await Register(client, confirm: false); var (keep, _) = await Register(NewClient()); Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync($"/api/v1/profiles/{me.Username}")).StatusCode);
        await Maintain(); await Database(async db => { Assert.True(await db.Users.AnyAsync(u => u.Id == me.Id)); await db.Users.ExecuteUpdateAsync(s => s.SetProperty(u => u.CreatedAt, DateTimeOffset.UtcNow.AddDays(-8))); });
        await Maintain(); await Database(async db => { Assert.False(await db.Users.AnyAsync(u => u.Id == me.Id)); Assert.True(await db.Users.AnyAsync(u => u.Id == keep.Id)); });
    }
    [Fact] public async Task S07_Mail_quota_limits_each_recipient_and_pauses_registration()
    {
        var (me, _) = await Register(client); for (var i = 0; i < 5; i++) { await Write(client, HttpMethod.Post, "/auth/recover-password", new RecoverPasswordRequest(me.Email)); await Database(db => db.Outbox.ExecuteUpdateAsync(s => s.SetProperty(e => e.CreatedAt, DateTimeOffset.UtcNow.AddMinutes(-2)))); }
        await Database(async db => Assert.Equal(3, await db.Outbox.CountAsync(e => e.SubjectId == me.Id)));
        await using var limited = factory.WithWebHostBuilder(b => b.UseSetting("Email:DailyLimit", "3")); using var c = limited.CreateClient(new() { BaseAddress = new Uri("http://localhost") });
        using var r = await Write(c, HttpMethod.Post, "/auth/register", new RegisterRequest("quota@example.invalid", "a private test passphrase 42", "quotaperson", "Synthetic", "Person", new(1992, 2, 1), true, "es", AcceptedAgreements())); Assert.Equal("503:registration_paused", await Code(r));
    }
    // ---- Network limits
    [Fact] public async Task S04_Only_the_shared_key_can_state_the_visitor_address()
    {
        const string key = "synthetic-proxy-key-with-32-characters"; await using var host = factory.WithWebHostBuilder(b => b.UseSetting("RateLimits:Factor", "1").UseSetting("Security:ProxyKey", key)); using var c = host.CreateClient(new() { BaseAddress = new Uri("http://localhost") });
        async Task<HttpResponseMessage> Search(string ip, string? secret) { using var q = new HttpRequestMessage(HttpMethod.Get, "/api/v1/discovery/hashtags?query=a"); q.Headers.Add("X-BuzzUp-Client-IP", ip); if (secret is not null) q.Headers.Add("X-BuzzUp-Proxy-Key", secret); return await c.SendAsync(q); }
        for (var i = 0; i < 60; i++) Assert.Equal(HttpStatusCode.OK, (await Search("203.0.113.7", key)).StatusCode);
        using var over = await Search("203.0.113.7", key); Assert.Equal("429:rate_limited", await Code(over)); Assert.True(over.Headers.RetryAfter!.Delta > TimeSpan.Zero); Assert.Equal(HttpStatusCode.OK, (await Search("203.0.113.8", key)).StatusCode);
        for (var i = 0; i < 60; i++) (await Search($"198.51.100.{i}", i % 2 == 0 ? null : "wrong")).Dispose(); Assert.Equal(HttpStatusCode.TooManyRequests, (await Search("198.51.100.200", null)).StatusCode);
    }
    [Fact] public async Task S05_Publishing_has_a_minute_and_a_daily_limit()
    {
        var (me, r) = await Register(client); await using var host = factory.WithWebHostBuilder(b => b.UseSetting("RateLimits:Factor", "1").UseSetting("Usage:PostsPerDay", "8")); using var c = host.CreateClient(new() { BaseAddress = new Uri("http://localhost") });
        await Write(c, HttpMethod.Post, "/auth/login", new LoginRequest(r.Email, r.Password)); var codes = new List<string>(); for (var i = 0; i < 11; i++) { using var p = await Write(c, HttpMethod.Post, "/posts", Post("Limit " + i)); codes.Add(p.IsSuccessStatusCode ? "ok" : await Code(p)); }
        Assert.Equal([.. Enumerable.Repeat("ok", 8), "429:daily_post_limit", "429:daily_post_limit", "429:rate_limited"], codes);
    }
    // ---- Input
    [Fact] public async Task S25_Invalid_input_is_the_callers_error()
    {
        await Register(client); string Cur(object o) => Uri.EscapeDataString(Convert.ToBase64String(System.Text.Json.JsonSerializer.SerializeToUtf8Bytes(o))); var at = DateTimeOffset.UtcNow.ToOffset(TimeSpan.FromHours(3));
        var p = (await (await Write(client, HttpMethod.Post, "/posts", Post("x"))).Content.ReadFromJsonAsync<PostView>())!; var stacked = "a" + new string('\u0301', 2000);
        var responses = new[] {
            await Write(client, HttpMethod.Post, "/posts", Post("a\0b")), await Write(client, HttpMethod.Post, "/posts", Post(stacked)), await client.GetAsync("/api/v1/feed?query=a%00b"),
            await client.GetAsync("/api/v1/feed?cursor=" + Cur(new { At = at, Id = Guid.NewGuid(), Kind = "discover", Topic = (string?)null, Query = (string?)null })), await client.GetAsync($"/api/v1/posts/{p.Id}/comments?cursor=" + Cur(new { Post = p.Id, At = at, Id = Guid.NewGuid() })),
            await Write(client, HttpMethod.Put, "/me/profile", new { bio = (string?)null, showRealName = false }), await Write(client, HttpMethod.Put, "/me/profile", new { bio = stacked, showRealName = false }), await Write(client, HttpMethod.Post, "/auth/register", new { }) };
        Assert.All(responses, r => Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode));
    }
    [Fact] public async Task Followers_only_content_does_not_leak_through_other_routes()
    {
        var (me, _) = await Register(client); using var guest = NewClient(); const string mark = "zqxsyntheticmark"; var m = (await (await Upload(client, SyntheticPng())).Content.ReadFromJsonAsync<MediaView>())!;
        var p = (await (await Write(client, HttpMethod.Post, "/posts", Post($"{mark} #{mark}tag", PostAudience.Followers) with { Topic = mark + "topic", MediaIds = [m.Id] })).Content.ReadFromJsonAsync<PostView>())!; Assert.Contains(mark, await client.GetStringAsync("/api/v1/feed"));
        foreach (var x in new[] { "feed", $"feed?query=%23{mark}tag", $"profiles/{me.Username}/posts", "discovery/trending", "discovery/categories", "discovery/hashtags?query=zqx" }) Assert.DoesNotContain(mark, await guest.GetStringAsync("/api/v1/" + x));
        foreach (var x in new[] { $"posts/{p.Id}", $"posts/{p.Id}/comments", $"posts/{p.Id}/replies", $"media/{m.Id}" }) Assert.Equal(HttpStatusCode.NotFound, (await guest.GetAsync("/api/v1/" + x)).StatusCode);
    }
}
public sealed class SecurityDomainTests
{
    [Theory] [InlineData("administrator")] [InlineData("buzzup.support")] [InlineData("So.porte")] [InlineData("security24")] [InlineData("the.buzzup.team")] public void S26_Team_names_are_reserved(string name) => Assert.True(ReservedUsernames.Contains(name));
    [Theory] [InlineData("teamwork")] [InlineData("modesto")] [InlineData("infografia")] [InlineData("ana.lopez")] public void Ordinary_names_are_available(string name) => Assert.False(ReservedUsernames.Contains(name));
    [Fact] public void S24_Text_limits_count_emoji_as_people_do_and_reject_stacked_marks()
    {
        const string family = "👨‍👩‍👧‍👦"; Assert.Equal(family, TextRules.Required(family, 3, "x")); Assert.Equal(10_000, TextRules.Required(new string('ñ', 10_000), 10_000, "x").Length);
        Assert.Throws<RuleViolation>(() => TextRules.Required(new string('a', 10_001), 10_000, "x")); Assert.Throws<RuleViolation>(() => TextRules.Required("a" + new string('\u0301', 200), 10_000, "x"));
    }
}
