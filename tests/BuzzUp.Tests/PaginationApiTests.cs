using System.Net;
using System.Net.Http.Json;
using BuzzUp.Application;
using BuzzUp.Domain.Publishing;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.Extensions.DependencyInjection;

namespace BuzzUp.Tests;

public sealed partial class ApiTests
{
    [Fact]
    public async Task Profile_pagination_accepts_an_empty_start_and_rejects_foreign_or_malformed_cursors()
    {
        var (account, _) = await Register(client);
        var expected = await SeedTimeline(account.Id, 25);
        using var guest = NewClient();
        var path = $"/api/v1/profiles/{account.Username}/posts?tab=all";
        var first = (await guest.GetFromJsonAsync<FeedPage>(path))!;
        Assert.Equal(20, first.Items.Count);
        Assert.NotNull(first.NextCursor);
        Assert.Equal(expected.Take(20), first.Items.Select(p => p.Id));
        foreach (var cursor in new[] { "", "%20%20", "%09" })
        {
            var page = (await guest.GetFromJsonAsync<FeedPage>(path + "&cursor=" + cursor))!;
            Assert.Equal(first.Items.Select(p => p.Id), page.Items.Select(p => p.Id));
            Assert.Equal(first.NextCursor, page.NextCursor);
        }
        var next = (await guest.GetFromJsonAsync<FeedPage>(path + "&cursor=" + Uri.EscapeDataString(first.NextCursor!)))!;
        Assert.Equal(expected.Skip(20), next.Items.Select(p => p.Id));
        Assert.Null(next.NextCursor);
        Assert.Empty(first.Items.Select(p => p.Id).Intersect(next.Items.Select(p => p.Id)));
        await AssertInvalidCursor(guest, path + "&cursor=not-base64");
        await AssertInvalidCursor(guest, path.Replace("tab=all", "tab=photos") + "&cursor=" + Uri.EscapeDataString(first.NextCursor!));
        using var other = NewClient();
        var (second, _) = await Register(other);
        await AssertInvalidCursor(guest, path.Replace(account.Username, second.Username) + "&cursor=" + Uri.EscapeDataString(first.NextCursor!));
    }

    [Fact]
    public async Task Comment_pagination_accepts_an_empty_start_and_preserves_post_scope()
    {
        var (account, _) = await Register(client);
        var postIds = await SeedTimeline(account.Id, 2);
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>();
            var start = DateTimeOffset.UtcNow.AddHours(-1);
            db.Replies.AddRange(Enumerable.Range(0, 55).Select(i => Reply.Create(postIds[0], account.Id, $"Synthetic comment {i}", start.AddSeconds(i))));
            await db.SaveChangesAsync();
        }
        using var guest = NewClient();
        var path = $"/api/v1/posts/{postIds[0]}/comments";
        var first = (await guest.GetFromJsonAsync<CommentPage>(path))!;
        Assert.Equal(50, first.Items.Count);
        Assert.NotNull(first.NextCursor);
        foreach (var cursor in new[] { "", "%20%20", "%09" })
        {
            var page = (await guest.GetFromJsonAsync<CommentPage>(path + "?cursor=" + cursor))!;
            Assert.Equal(first.Items.Select(p => p.Id), page.Items.Select(p => p.Id));
        }
        var next = (await guest.GetFromJsonAsync<CommentPage>(path + "?cursor=" + Uri.EscapeDataString(first.NextCursor!)))!;
        Assert.Equal(5, next.Items.Count);
        Assert.Null(next.NextCursor);
        Assert.Equal(55, first.Items.Concat(next.Items).Select(p => p.Id).Distinct().Count());
        await AssertInvalidCursor(guest, path + "?cursor=not-base64");
        await AssertInvalidCursor(guest, path.Replace(postIds[0].ToString(), postIds[1].ToString()) + "?cursor=" + Uri.EscapeDataString(first.NextCursor!));
    }

    [Fact]
    public async Task Feed_and_reels_accept_an_empty_start_without_disabling_cursor_validation()
    {
        var (account, _) = await Register(client);
        var expected = await SeedTimeline(account.Id, 25);
        using var guest = NewClient();
        foreach (var kind in new[] { "discover", "reels" })
        {
            var path = $"/api/v1/feed?kind={kind}";
            var first = (await guest.GetFromJsonAsync<FeedPage>(path))!;
            foreach (var cursor in new[] { "", "%20%20", "%09" })
            {
                var page = (await guest.GetFromJsonAsync<FeedPage>(path + "&cursor=" + cursor))!;
                Assert.Equal(first.Items.Select(p => p.Id), page.Items.Select(p => p.Id));
                Assert.Equal(first.NextCursor, page.NextCursor);
            }
            await AssertInvalidCursor(guest, path + "&cursor=not-base64");
            if (kind == "discover")
            {
                Assert.NotNull(first.NextCursor);
                var next = (await guest.GetFromJsonAsync<FeedPage>(path + "&cursor=" + Uri.EscapeDataString(first.NextCursor!)))!;
                Assert.Equal(expected, first.Items.Concat(next.Items).Select(p => p.Id));
                Assert.Null(next.NextCursor);
                await AssertInvalidCursor(guest, "/api/v1/feed?kind=reels&cursor=" + Uri.EscapeDataString(first.NextCursor!));
            }
            else Assert.Empty(first.Items);
        }
    }

    private async Task<Guid[]> SeedTimeline(Guid author, int count)
    {
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>();
        var start = DateTimeOffset.UtcNow.AddHours(-2);
        var posts = Enumerable.Range(0, count).Select(i => BuzzUp.Domain.Publishing.Post.Create(author, Guid.NewGuid(), $"Synthetic pagination post {i}", "general", PostAudience.Public, ContentCategory.General, start.AddSeconds(i))).ToArray();
        db.Posts.AddRange(posts);
        await db.SaveChangesAsync();
        return posts.Reverse().Select(p => p.Id).ToArray();
    }

    private static async Task AssertInvalidCursor(HttpClient client, string path)
    {
        using var response = await client.GetAsync(path);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("cursor_invalid", await response.Content.ReadAsStringAsync());
    }
}
