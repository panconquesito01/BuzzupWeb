using BuzzUp.Application;
using BuzzUp.Domain.Moderation;
using BuzzUp.Infrastructure.Identity;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
namespace BuzzUp.Infrastructure.Maintenance;

/// <summary>Applies the retention periods. Every step can be repeated safely.</summary>
public sealed class MaintenanceService(BuzzUpDbContext db, IMediaFiles files, IClock clock)
{
    public static readonly TimeSpan DeletionGrace = TimeSpan.FromDays(14), WithdrawnRetention = TimeSpan.FromDays(30),
        UnconfirmedRetention = TimeSpan.FromDays(7), UnusedUploadRetention = TimeSpan.FromHours(24);

    public async Task RunAsync(CancellationToken ct)
    {
        await ExpireRecordsAsync(ct);
        await DeleteUnconfirmedAccountsAsync(ct);
        var limit = clock.UtcNow - DeletionGrace;
        foreach (var id in await db.Users.Where(u => u.Status == AccountStatus.DeletionPending && u.DeletionRequestedAt <= limit).OrderBy(u => u.DeletionRequestedAt).Select(u => u.Id).Take(50).ToListAsync(ct))
            await EraseAccountAsync(id, limit, ct);
        await EraseWithdrawnContentAsync(ct);
        await DeleteUnusedMediaAsync(ct);
    }

    private async Task ExpireRecordsAsync(CancellationToken ct)
    {
        var now = clock.UtcNow; var sessions = now - AccountSessions.MaximumAge; var month = now.AddDays(-30); var codes = now.AddMinutes(-10);
        await db.Sessions.Where(s => s.CreatedAt <= sessions).ExecuteDeleteAsync(ct);
        await db.UsedAuthenticatorCodes.Where(c => c.UsedAt <= codes).ExecuteDeleteAsync(ct);
        await db.UsernameHolds.Where(h => h.ExpiresAt <= now).ExecuteDeleteAsync(ct);
        // Publication events have no consumer yet; delivered mail only needs to count towards daily limits.
        await db.Outbox.Where(e => e.CreatedAt <= month && (e.CompletedAt != null || e.Type == "PostPublished.v1" || e.Type == "PostEdited.v1")).ExecuteDeleteAsync(ct);
    }

    private async Task DeleteUnconfirmedAccountsAsync(CancellationToken ct)
    {
        var limit = clock.UtcNow - UnconfirmedRetention;
        // An unconfirmed account never signed in, so it cannot own content.
        var ids = await db.Users.Where(u => !u.EmailConfirmed && u.Status == AccountStatus.Active && u.CreatedAt <= limit && u.LastLoginAt == null
            && !db.Posts.Any(p => p.AuthorId == u.Id)).OrderBy(u => u.CreatedAt).Select(u => u.Id).Take(500).ToListAsync(ct);
        if (ids.Count == 0) return;
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        // Lock the rows: someone may be confirming the account at this moment.
        var locked = await db.Users.FromSqlInterpolated($"""SELECT * FROM "AspNetUsers" WHERE "Id" = ANY({ids.ToArray()}) AND NOT "EmailConfirmed" FOR UPDATE SKIP LOCKED""").AsNoTracking().Select(u => u.Id).ToListAsync(ct);
        await db.AgreementReceipts.Where(a => locked.Contains(a.AccountId)).ExecuteDeleteAsync(ct);
        await db.Outbox.Where(e => e.SubjectId != null && locked.Contains(e.SubjectId.Value)).ExecuteUpdateAsync(s => s.SetProperty(e => e.Payload, "").SetProperty(e => e.CompletedAt, e => e.CompletedAt ?? clock.UtcNow), ct);
        await db.Profiles.Where(p => locked.Contains(p.Id)).ExecuteDeleteAsync(ct);
        await db.Users.Where(u => locked.Contains(u.Id)).ExecuteDeleteAsync(ct);
        await transaction.CommitAsync(ct);
    }

    /// <summary>Removes personal data and content. An empty row remains so that other people's conversations keep their structure.</summary>
    private async Task EraseAccountAsync(Guid id, DateTimeOffset limit, CancellationToken ct)
    {
        var now = clock.UtcNow; var name = "deleted." + Guid.NewGuid().ToString("N")[..16]; var mail = $"{id:N}@deleted.invalid";
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var due = await db.Users.FromSqlInterpolated($"""SELECT * FROM "AspNetUsers" WHERE "Id" = {id} FOR UPDATE""").AsNoTracking().ToListAsync(ct);
        if (due.SingleOrDefault() is not { Status: AccountStatus.DeletionPending } account || account.DeletionRequestedAt > limit) return;
        var posts = db.Posts.Where(p => p.AuthorId == id); var replies = db.Replies.Where(r => r.AuthorId == id);
        await db.PostTags.Where(t => posts.Any(p => p.Id == t.PostId)).ExecuteDeleteAsync(ct);
        await db.PostAttachments.Where(a => posts.Any(p => p.Id == a.PostId)).ExecuteDeleteAsync(ct);
        await db.CommentAttachments.Where(a => replies.Any(r => r.Id == a.CommentId)).ExecuteDeleteAsync(ct);
        await posts.ExecuteUpdateAsync(s => s.SetProperty(p => p.Title, "").SetProperty(p => p.Body, "").SetProperty(p => p.GifId, (string?)null)
            .SetProperty(p => p.Withdrawn, true).SetProperty(p => p.WithdrawnAt, now), ct);
        await replies.ExecuteUpdateAsync(s => s.SetProperty(r => r.Body, "").SetProperty(r => r.GifId, (string?)null).SetProperty(r => r.Removed, true).SetProperty(r => r.RemovedAt, now), ct);
        await db.Likes.Where(x => x.AccountId == id).ExecuteDeleteAsync(ct);
        await db.CommentLikes.Where(x => x.AccountId == id).ExecuteDeleteAsync(ct);
        await db.Saves.Where(x => x.AccountId == id).ExecuteDeleteAsync(ct);
        await db.Reposts.Where(x => x.AccountId == id).ExecuteDeleteAsync(ct);
        await db.Follows.Where(x => x.FollowerId == id || x.FolloweeId == id).ExecuteDeleteAsync(ct);
        await db.Blocks.Where(x => x.BlockerId == id || x.BlockedId == id).ExecuteDeleteAsync(ct);
        await db.Notifications.Where(x => x.RecipientId == id || x.ActorId == id).ExecuteDeleteAsync(ct);
        await db.Reports.Where(x => x.ReporterId == id).ExecuteUpdateAsync(s => s.SetProperty(x => x.Details, ""), ct);
        await db.UserTokens.Where(x => x.UserId == id).ExecuteDeleteAsync(ct);
        await db.UserLogins.Where(x => x.UserId == id).ExecuteDeleteAsync(ct);
        await db.UserClaims.Where(x => x.UserId == id).ExecuteDeleteAsync(ct);
        await db.Set<IdentityUserPasskey<Guid>>().Where(x => x.UserId == id).ExecuteDeleteAsync(ct);
        await db.Sessions.Where(x => x.AccountId == id).ExecuteDeleteAsync(ct);
        await db.UsedAuthenticatorCodes.Where(x => x.AccountId == id).ExecuteDeleteAsync(ct);
        await db.Outbox.Where(x => x.SubjectId == id).ExecuteDeleteAsync(ct);
        await db.Profiles.Where(p => p.Id == id).ExecuteUpdateAsync(s => s.SetProperty(p => p.Username, name).SetProperty(p => p.FirstName, "").SetProperty(p => p.LastName, "")
            .SetProperty(p => p.BirthDate, new DateOnly(1900, 1, 1)).SetProperty(p => p.Bio, "").SetProperty(p => p.ShowRealName, false)
            .SetProperty(p => p.Gender, "").SetProperty(p => p.Pronouns, "").SetProperty(p => p.Country, "").SetProperty(p => p.City, "")
            .SetProperty(p => p.Website, "").SetProperty(p => p.SecondaryPhone, "").SetProperty(p => p.Interests, Array.Empty<string>())
            .SetProperty(p => p.AvatarId, (Guid?)null).SetProperty(p => p.CoverId, (Guid?)null).SetProperty(p => p.CommercialConsent, false), ct);
        await db.Users.Where(u => u.Id == id).ExecuteUpdateAsync(s => s.SetProperty(u => u.UserName, name).SetProperty(u => u.NormalizedUserName, name.ToUpperInvariant())
            .SetProperty(u => u.Email, mail).SetProperty(u => u.NormalizedEmail, mail.ToUpperInvariant()).SetProperty(u => u.EmailConfirmed, false)
            .SetProperty(u => u.PasswordHash, (string?)null).SetProperty(u => u.PhoneNumber, (string?)null).SetProperty(u => u.TwoFactorEnabled, false)
            .SetProperty(u => u.SecurityStamp, Guid.NewGuid().ToString()).SetProperty(u => u.LastLoginAt, (DateTimeOffset?)null)
            .SetProperty(u => u.Role, "member").SetProperty(u => u.Status, AccountStatus.Deleted), ct);
        await transaction.CommitAsync(ct);
    }

    private async Task EraseWithdrawnContentAsync(CancellationToken ct)
    {
        var limit = clock.UtcNow - WithdrawnRetention;
        // Content under an open report stays until a moderator decides.
        var posts = await db.Posts.Where(p => p.Withdrawn && p.WithdrawnAt <= limit
            && (p.Body != "" || p.Title != "" || p.GifId != null || db.PostAttachments.Any(a => a.PostId == p.Id))
            && !db.Reports.Any(r => r.Status == ReportStatus.Open && r.TargetKind == TargetKind.Post && r.TargetId == p.Id)).OrderBy(p => p.WithdrawnAt).Select(p => p.Id).Take(500).ToListAsync(ct);
        if (posts.Count > 0)
        {
            await db.PostTags.Where(t => posts.Contains(t.PostId)).ExecuteDeleteAsync(ct);
            await db.PostAttachments.Where(a => posts.Contains(a.PostId)).ExecuteDeleteAsync(ct);
            await db.Posts.Where(p => posts.Contains(p.Id)).ExecuteUpdateAsync(s => s.SetProperty(p => p.Title, "").SetProperty(p => p.Body, "").SetProperty(p => p.GifId, (string?)null), ct);
        }
        await db.CommentAttachments.Where(a => db.Replies.Any(r => r.Id == a.CommentId && r.Removed && r.RemovedAt <= limit
            && !db.Reports.Any(x => x.Status == ReportStatus.Open && x.TargetKind == TargetKind.Comment && x.TargetId == r.Id))).ExecuteDeleteAsync(ct);
    }

    private async Task DeleteUnusedMediaAsync(CancellationToken ct)
    {
        var limit = clock.UtcNow - UnusedUploadRetention;
        var unused = await db.MediaAssets.AsNoTracking().Where(a => a.CreatedAt <= limit && !db.PostAttachments.Any(x => x.MediaId == a.Id)
            && !db.CommentAttachments.Any(x => x.MediaId == a.Id) && !db.Profiles.Any(p => p.AvatarId == a.Id || p.CoverId == a.Id))
            .OrderBy(a => a.CreatedAt).Take(500).ToListAsync(ct);
        foreach (var asset in unused)
        {
            try
            {
                if (await db.MediaAssets.Where(a => a.Id == asset.Id && !db.Profiles.Any(p => p.AvatarId == a.Id || p.CoverId == a.Id)).ExecuteDeleteAsync(ct) == 0) continue;
            }
            catch (Npgsql.PostgresException e) when (e.SqlState == Npgsql.PostgresErrorCodes.ForeignKeyViolation) { continue; } // It was attached meanwhile.
            // A profile photo and its publication can share one file.
            if (!await db.MediaAssets.AnyAsync(a => a.StorageKey == asset.StorageKey, ct))
                await files.DeleteAsync(new(asset.StorageKey, asset.PosterKey, asset.MimeType, asset.Kind, asset.Width, asset.Height, asset.Duration), ct);
        }
        // Files left behind by a crash between processing and saving.
        var candidates = files.ListOlderThan(limit).Take(5000).ToArray();
        var known = (await db.MediaAssets.Where(a => candidates.Contains(a.StorageKey) || candidates.Contains(a.PosterKey)).Select(a => new { a.StorageKey, a.PosterKey }).ToListAsync(ct))
            .SelectMany(a => new[] { a.StorageKey, a.PosterKey }).ToHashSet();
        foreach (var orphan in candidates.Where(c => !known.Contains(c))) files.DeleteOrphan(orphan);
    }
}
