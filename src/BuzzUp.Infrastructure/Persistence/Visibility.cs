using BuzzUp.Domain.Common;
using BuzzUp.Domain.Profiles;
using BuzzUp.Domain.Publishing;
using Microsoft.EntityFrameworkCore;
namespace BuzzUp.Infrastructure.Persistence;

/// <summary>Single definition of what a viewer may see. Every read of profiles, posts, comments and media goes through it.</summary>
public sealed class Visibility(BuzzUpDbContext db)
{
    public IQueryable<MemberProfile> Profiles(Guid? viewer) => db.Profiles.AsNoTracking().Where(p =>
        db.Users.Any(u => u.Id == p.Id && u.EmailConfirmed && u.Status == AccountStatus.Active)
        && !db.Blocks.Any(x => (x.BlockerId == viewer && x.BlockedId == p.Id) || (x.BlockerId == p.Id && x.BlockedId == viewer)));

    public IQueryable<Post> Posts(Guid? viewer)
    {
        var authors = Profiles(viewer);
        return db.Posts.AsNoTracking().Where(p => !p.Withdrawn && !p.ModerationHidden && p.Category == ContentCategory.General
            && authors.Any(a => a.Id == p.AuthorId)
            && (p.Audience == PostAudience.Public || p.AuthorId == viewer
                || db.Follows.Any(f => f.FollowerId == viewer && f.FolloweeId == p.AuthorId)));
    }

    /// <summary>Comments still shown with their text and author. It does not check access to the post.</summary>
    public IQueryable<Reply> Comments(Guid? viewer)
    {
        var authors = Profiles(viewer);
        return db.Replies.AsNoTracking().Where(r => !r.Removed && !r.ModerationHidden && authors.Any(a => a.Id == r.AuthorId));
    }

    public Task<bool> CanSeeAccountAsync(Guid account, Guid? viewer, CancellationToken ct) => Profiles(viewer).AnyAsync(p => p.Id == account, ct);
}

internal static class PageCursor
{
    public static T Read<T>(string cursor) where T : class
    {
        try
        {
            if (cursor.Length > 2048) throw new FormatException();
            return System.Text.Json.JsonSerializer.Deserialize<T>(Convert.FromBase64String(cursor)) ?? throw new FormatException();
        }
        catch (Exception e) when (e is FormatException or System.Text.Json.JsonException) { throw new RuleViolation("cursor_invalid"); }
    }
    public static string Write<T>(T value) => Convert.ToBase64String(System.Text.Json.JsonSerializer.SerializeToUtf8Bytes(value));
    /// <summary>PostgreSQL only accepts UTC instants; any other offset is a tampered cursor.</summary>
    public static DateTimeOffset Utc(DateTimeOffset at) => at.Offset == TimeSpan.Zero ? at : throw new RuleViolation("cursor_invalid");
}
