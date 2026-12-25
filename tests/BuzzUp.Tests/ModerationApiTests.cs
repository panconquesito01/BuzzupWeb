using System.Net;
using System.Net.Http.Json;
using BuzzUp.Application;
using BuzzUp.Domain.Moderation;
using BuzzUp.Domain.Publishing;
using Microsoft.EntityFrameworkCore;
namespace BuzzUp.Tests;

public sealed partial class ApiTests
{
    private async Task<HttpClient> Moderator()
    {
        var c = NewClient(); var (me, r) = await Register(c); await Database(db => db.Users.Where(u => u.Id == me.Id).ExecuteUpdateAsync(s => s.SetProperty(u => u.Role, "moderator")));
        using var early = await c.GetAsync("/api/v1/moderation/reports"); Assert.Equal("403:moderator_two_factor_required", await Code(early)); await EnableTwoFactor(c, r.Password); return c;
    }
    [Fact] public async Task Ordinary_members_cannot_use_any_moderation_route()
    {
        await Register(client); foreach (var x in new[] { "reports", "log", "switches" }) Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync("/api/v1/moderation/" + x)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await Write(client, HttpMethod.Post, "/moderation/actions", new ModerationCommand("remove", TargetKind.Post, Guid.NewGuid(), "x"))).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await Write(client, HttpMethod.Put, "/moderation/switches/uploads", new { value = true })).StatusCode);
    }
    [Fact] public async Task Reports_are_unique_reviewed_and_the_author_cannot_undo_a_removal()
    {
        var (author, r) = await Register(client); using var reader = NewClient(); await Register(reader); using var guest = NewClient(); using var moderator = await Moderator();
        var m = (await (await Upload(client, SyntheticPng())).Content.ReadFromJsonAsync<MediaView>())!; var p = (await (await Write(client, HttpMethod.Post, "/posts", Post("Reported") with { MediaIds = [m.Id] })).Content.ReadFromJsonAsync<PostView>())!;
        var secret = (await (await Write(client, HttpMethod.Post, "/posts", Post("Hidden", PostAudience.Followers))).Content.ReadFromJsonAsync<PostView>())!; var report = new CreateReport(TargetKind.Post, p.Id, ReportReason.Harassment, "Synthetic reason");
        await Task.WhenAll(Enumerable.Range(0, 4).Select(_ => Write(reader, HttpMethod.Post, "/reports", report))); Assert.Equal(HttpStatusCode.NotFound, (await Write(reader, HttpMethod.Post, "/reports", report with { TargetId = secret.Id })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Write(client, HttpMethod.Post, "/reports", report)).StatusCode);
        var item = Assert.Single((await moderator.GetFromJsonAsync<ReportPage>("/api/v1/moderation/reports"))!.Items); Assert.Equal((author.Username, "Reported", 1), (item.Username, item.Body, item.OpenReports));
        Assert.Equal(HttpStatusCode.BadRequest, (await Write(moderator, HttpMethod.Post, "/moderation/actions", new ModerationCommand("remove", TargetKind.Post, p.Id, " "))).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await Write(moderator, HttpMethod.Post, "/moderation/actions", new ModerationCommand("remove", TargetKind.Post, p.Id, "Breaks the rules"))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await guest.GetAsync($"/api/v1/posts/{p.Id}")).StatusCode); Assert.Equal(HttpStatusCode.NotFound, (await guest.GetAsync($"/api/v1/media/{m.Id}")).StatusCode); Assert.Equal(HttpStatusCode.OK, (await moderator.GetAsync($"/api/v1/media/{m.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Write(client, HttpMethod.Put, $"/posts/{p.Id}", new EditPostRequest(Guid.NewGuid(), p.Revision + 1, "Back", "general", PostAudience.Public, [m.Id]))).StatusCode);
        Assert.Empty((await moderator.GetFromJsonAsync<ReportPage>("/api/v1/moderation/reports"))!.Items); await Write(moderator, HttpMethod.Post, "/moderation/actions", new ModerationCommand("restore", TargetKind.Post, p.Id, "Reviewed again")); Assert.Equal(HttpStatusCode.OK, (await guest.GetAsync($"/api/v1/posts/{p.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await Write(moderator, HttpMethod.Post, "/moderation/actions", new ModerationCommand("suspend", TargetKind.Post, p.Id, "Repeated"))).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/v1/me")).StatusCode); using var login = await Write(client, HttpMethod.Post, "/auth/login", new LoginRequest(r.Email, r.Password)); Assert.Equal("400:account_suspended", await Code(login));
        Assert.Equal(["suspend", "restore", "remove"], (await moderator.GetFromJsonAsync<ModerationLogView[]>("/api/v1/moderation/log"))!.Select(x => x.Action));
        var self = (await moderator.GetFromJsonAsync<MyAccount>("/api/v1/me"))!; Assert.Equal(HttpStatusCode.Forbidden, (await Write(moderator, HttpMethod.Post, "/moderation/actions", new ModerationCommand("suspend", TargetKind.Profile, self.Id, "x"))).StatusCode);
    }
    [Fact] public async Task Blocking_works_both_ways_and_on_open_conversations()
    {
        var (a, _) = await Register(client); using var other = NewClient(); var (b, _) = await Register(other); using var third = NewClient(); await Register(third);
        var p = (await (await Write(client, HttpMethod.Post, "/posts", Post("Mine"))).Content.ReadFromJsonAsync<PostView>())!; var theirs = (await (await Write(other, HttpMethod.Post, "/posts", Post("Theirs"))).Content.ReadFromJsonAsync<PostView>())!; var open = (await (await Write(third, HttpMethod.Post, "/posts", Post("Shared"))).Content.ReadFromJsonAsync<PostView>())!;
        await Write(other, HttpMethod.Put, $"/relationships/{a.Id}/follow", new { value = true }); await Write(other, HttpMethod.Post, $"/posts/{open.Id}/comments", new CreateComment(Guid.NewGuid(), "From blocked")); var comment = (await client.GetFromJsonAsync<CommentPage>($"/api/v1/posts/{open.Id}/comments"))!.Items.Single();
        Assert.Equal(HttpStatusCode.NoContent, (await Write(client, HttpMethod.Put, $"/relationships/{b.Id}/block", new { value = true })).StatusCode);
        foreach (var (method, path, body) in new (HttpMethod, string, object)[] { (HttpMethod.Put, $"/posts/{p.Id}/like", new { value = true }), (HttpMethod.Post, $"/posts/{p.Id}/comments", new CreateComment(Guid.NewGuid(), "x")), (HttpMethod.Put, $"/relationships/{a.Id}/follow", new { value = true }) }) Assert.Equal(HttpStatusCode.NotFound, (await Write(other, method, path, body)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync($"/api/v1/posts/{theirs.Id}")).StatusCode); Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync($"/api/v1/profiles/{a.Username}")).StatusCode); Assert.Equal(HttpStatusCode.NotFound, (await Write(client, HttpMethod.Put, $"/comments/{comment.Id}/like", new { value = true })).StatusCode);
        Assert.Equal("", (await client.GetFromJsonAsync<CommentPage>($"/api/v1/posts/{open.Id}/comments"))!.Items.Single().Body); Assert.Equal("From blocked", (await third.GetFromJsonAsync<CommentPage>($"/api/v1/posts/{open.Id}/comments"))!.Items.Single().Body); Assert.Empty((await client.GetFromJsonAsync<NotificationPage>("/api/v1/me/notifications"))!.Items);
        Assert.Equal(b.Username, Assert.Single((await client.GetFromJsonAsync<BlockedAccount[]>("/api/v1/me/blocks"))!).Username); await Write(client, HttpMethod.Put, $"/relationships/{b.Id}/block", new { value = false });
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync($"/api/v1/posts/{theirs.Id}")).StatusCode); Assert.Equal(0, (await client.GetFromJsonAsync<PublicProfile>($"/api/v1/profiles/{a.Username}"))!.Followers);
    }
    [Fact] public async Task Paused_areas_stop_new_activity_without_affecting_reading()
    {
        await Register(client); using var moderator = await Moderator(); foreach (var x in SiteSwitch.All) Assert.Equal(HttpStatusCode.NoContent, (await Write(moderator, HttpMethod.Put, "/moderation/switches/" + x, new { value = true })).StatusCode);
        using var post = await Write(client, HttpMethod.Post, "/posts", Post("x")); Assert.Equal("503:publishing_paused", await Code(post)); using var upload = await Upload(client, SyntheticPng()); Assert.Equal("503:uploads_paused", await Code(upload));
        using var register = await Write(client, HttpMethod.Post, "/auth/register", new RegisterRequest("paused@example.invalid", "a private test passphrase 42", "pausedperson", "Synthetic", "Person", new(1992, 2, 1), true, "es", AcceptedAgreements())); Assert.Equal("503:registration_paused", await Code(register));
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/v1/feed")).StatusCode); await Write(moderator, HttpMethod.Put, "/moderation/switches/publishing", new { value = false }); Assert.Equal(HttpStatusCode.Created, (await Write(client, HttpMethod.Post, "/posts", Post("x"))).StatusCode);
    }
}
