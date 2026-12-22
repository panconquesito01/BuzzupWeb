using BuzzUp.Domain.Legal;
using BuzzUp.Domain.Notifications;
using BuzzUp.Domain.Profiles;
using BuzzUp.Domain.Publishing;
using BuzzUp.Domain.Relationships;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;

namespace BuzzUp.Tests;

public sealed partial class ApiTests
{
    private static async Task<Guid> AddCleanupAccount(BuzzUpDbContext db, string username, string first, string last,
        string? email = null, string? password = "synthetic-unused-hash")
    {
        var id = Guid.NewGuid();
        db.Users.Add(new Account { Id = id, UserName = username, NormalizedUserName = username.ToUpperInvariant(),
            Email = email ?? username + "@example.invalid", NormalizedEmail = (email ?? username + "@example.invalid").ToUpperInvariant(),
            PasswordHash = password, EmailConfirmed = true });
        db.Profiles.Add(MemberProfile.Create(id, username, first, last, new(1990, 1, 1), DateTimeOffset.UtcNow));
        await db.SaveChangesAsync();
        return id;
    }

    private async Task ExecuteFixtureCleanup(bool apply)
    {
        var sql = (await File.ReadAllTextAsync(Path.Combine(AppContext.BaseDirectory, "cleanup-development-fixtures.sql"))).TrimEnd();
        Assert.EndsWith("ROLLBACK;", sql);
        if (apply) sql = sql[..^"ROLLBACK;".Length] + "COMMIT;";
        await using var connection = new NpgsqlConnection(new NpgsqlConnectionStringBuilder(Admin) { Database = database }.ConnectionString);
        await connection.OpenAsync();
        await using var command = new NpgsqlCommand(sql, connection);
        await command.ExecuteNonQueryAsync();
    }

    [Fact] public async Task Fixture_cleanup_is_previewed_idempotent_and_preserves_real_accounts_and_posts()
    {
        var (real, _) = await Register(client);
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>();
        var now = DateTimeOffset.UtcNow;
        var seeded = await AddCleanupAccount(db, "mateo.dev", "Mateo", "Ríos", password: null);
        var browser = await AddCleanupAccount(db, "browsermxfixture", "HiddenBrowser", "Person");
        await AddCleanupAccount(db, "mailmxfixture", "EmailBrowser", "Fixture");
        await AddCleanupAccount(db, "review123456789a", "Revisión", "Sintética");
        // A matching username/name alone, or a reserved email domain alone, must not delete an account.
        var protectedSeedName = await AddCleanupAccount(db, "aliciatorres", "Alicia", "Torres", "alicia@different.invalid", null);
        var protectedBrowserName = await AddCleanupAccount(db, "browsermxordinary", "Ordinary", "Member");
        var own = BuzzUp.Domain.Publishing.Post.Create(real.Id, Guid.NewGuid(), "Keep the complete real post", "general", PostAudience.Public, ContentCategory.General, now);
        var sample = BuzzUp.Domain.Publishing.Post.Create(seeded, Guid.NewGuid(), "Synthetic sample", "general", PostAudience.Public, ContentCategory.General, now);
        sample.MarkAsSample();
        var fixturePost = BuzzUp.Domain.Publishing.Post.Create(browser, Guid.NewGuid(), "Synthetic browser post", "general", PostAudience.Public, ContentCategory.General, now);
        db.Posts.AddRange(own, sample, fixturePost);
        var fixtureComment = Reply.Create(own.Id, browser, "Synthetic comment on a real post", now);
        var ownComment = Reply.Create(own.Id, real.Id, "Keep my comment", now);
        db.Replies.AddRange(fixtureComment, ownComment);
        db.Likes.AddRange(new(own.Id, browser), new(fixturePost.Id, real.Id));
        db.Saves.Add(new(fixturePost.Id, real.Id));
        db.Reposts.Add(new(browser, own.Id, now));
        db.Follows.Add(Follow.Create(real.Id, browser));
        db.CommentLikes.Add(new(fixtureComment.Id, real.Id));
        db.Notifications.Add(SocialNotification.Create(real.Id, browser, NotificationKind.Comment, fixtureComment.Id, own.Id, fixtureComment.Id, now)!);
        db.Outbox.Add(new() { Type = "PostPublished.v1", Payload = System.Text.Json.JsonSerializer.Serialize(new { fixturePost.Id, fixturePost.AuthorId }), CreatedAt = now });
        var survivingOutbox = new OutboxEntry { Type = "unrelated.v1", Payload = "Unrelated non-JSON payload", CreatedAt = now };
        db.Outbox.Add(survivingOutbox);
        db.AgreementReceipts.Add(AgreementReceipt.Create(browser, "fixture", "fixture", "es", now, true, true, true, true));
        await db.SaveChangesAsync();
        await ExecuteFixtureCleanup(false);
        Assert.Equal(7, await db.Users.CountAsync());
        Assert.Equal(3, await db.Posts.CountAsync());
        await ExecuteFixtureCleanup(true);
        db.ChangeTracker.Clear();
        Assert.Equal(3, await db.Users.CountAsync());
        Assert.True(await db.Users.AnyAsync(a => a.Id == real.Id));
        Assert.True(await db.Users.AnyAsync(a => a.Id == protectedSeedName));
        Assert.True(await db.Users.AnyAsync(a => a.Id == protectedBrowserName));
        Assert.Equal(own.Body, (await db.Posts.SingleAsync()).Body);
        Assert.Equal(ownComment.Id, (await db.Replies.SingleAsync()).Id);
        Assert.False(await db.Likes.AnyAsync());
        Assert.False(await db.Saves.AnyAsync());
        Assert.False(await db.Follows.AnyAsync());
        Assert.False(await db.Reposts.AnyAsync());
        Assert.False(await db.CommentLikes.AnyAsync());
        Assert.False(await db.Notifications.AnyAsync());
        Assert.True(await db.Outbox.AnyAsync(o => o.Id == survivingOutbox.Id));
        Assert.False(await db.Outbox.AnyAsync(o => o.Type == "PostPublished.v1"));
        await ExecuteFixtureCleanup(true);
        Assert.Equal(3, await db.Users.CountAsync());
        Assert.Single(await db.Posts.ToListAsync());
    }

    [Fact] public async Task Fixture_cleanup_rolls_back_when_a_real_comment_would_be_orphaned()
    {
        var (real, _) = await Register(client);
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>();
        var fixture = await AddCleanupAccount(db, "browsermxparent", "HiddenBrowser", "Person");
        var now = DateTimeOffset.UtcNow;
        var post = BuzzUp.Domain.Publishing.Post.Create(real.Id, Guid.NewGuid(), "Real post", "general", PostAudience.Public, ContentCategory.General, now);
        var parent = Reply.Create(post.Id, fixture, "Synthetic parent", now);
        var child = Reply.Create(post.Id, real.Id, Guid.NewGuid(), parent.Id, 1, "Real child must remain visible", now);
        db.Posts.Add(post); db.Replies.AddRange(parent, child); await db.SaveChangesAsync();
        await Assert.ThrowsAsync<PostgresException>(() => ExecuteFixtureCleanup(true));
        Assert.Equal(2, await db.Users.CountAsync());
        Assert.Equal(2, await db.Replies.CountAsync());
        Assert.True(await db.Posts.AnyAsync(p => p.Id == post.Id));
    }
}
