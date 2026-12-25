using BuzzUp.Application;
using BuzzUp.Domain.Common;
using BuzzUp.Domain.Moderation;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;
namespace BuzzUp.Infrastructure.Moderation;

/// <summary>Tools every member has: reporting and blocking.</summary>
public sealed class SafetyStore(BuzzUpDbContext db, Visibility visible, IClock clock) : ISafety
{
    public async Task ReportAsync(Guid actor, CreateReport request, CancellationToken ct)
    {
        var report = Report.Create(actor, request.TargetKind, request.TargetId, request.Reason, request.Details, clock.UtcNow);
        // Only something the reporter can see, so that a report never confirms hidden content.
        var posts = visible.Posts(actor);
        var author = request.TargetKind switch {
            TargetKind.Post => await posts.Where(p => p.Id == request.TargetId).Select(p => (Guid?)p.AuthorId).SingleOrDefaultAsync(ct),
            TargetKind.Comment => await visible.Comments(actor).Where(r => r.Id == request.TargetId && posts.Any(p => p.Id == r.PostId)).Select(r => (Guid?)r.AuthorId).SingleOrDefaultAsync(ct),
            _ => await visible.Profiles(actor).Where(p => p.Id == request.TargetId).Select(p => (Guid?)p.Id).SingleOrDefaultAsync(ct) };
        if (author is null) throw new RuleViolation("report_target_unavailable");
        if (author == actor) throw new RuleViolation("report_own_content");
        db.Reports.Add(report);
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException e) when (e.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation }) { db.ChangeTracker.Clear(); }
    }

    public async Task SetBlockAsync(Guid actor, Guid target, bool value, CancellationToken ct)
    {
        if (actor == target) throw new RuleViolation("cannot_block_self");
        if (!value) { await db.Blocks.Where(b => b.BlockerId == actor && b.BlockedId == target).ExecuteDeleteAsync(ct); return; }
        if (!await db.Profiles.AnyAsync(p => p.Id == target, ct)) throw new RuleViolation("profile_unavailable");
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var now = clock.UtcNow;
        await db.Database.ExecuteSqlInterpolatedAsync($"""INSERT INTO "AccountBlocks" ("BlockerId", "BlockedId", "CreatedAt") VALUES ({actor}, {target}, {now}) ON CONFLICT DO NOTHING""", ct);
        await db.Follows.Where(f => (f.FollowerId == actor && f.FolloweeId == target) || (f.FollowerId == target && f.FolloweeId == actor)).ExecuteDeleteAsync(ct);
        await transaction.CommitAsync(ct);
    }

    public async Task<IReadOnlyList<BlockedAccount>> BlockedAsync(Guid actor, CancellationToken ct) =>
        await (from b in db.Blocks join p in db.Profiles on b.BlockedId equals p.Id where b.BlockerId == actor orderby b.CreatedAt descending
               select new BlockedAccount(p.Id, p.Username, b.CreatedAt)).Take(500).ToListAsync(ct);

    public async Task RequireOpenAsync(string area, CancellationToken ct)
    {
        if (await db.SiteSwitches.AnyAsync(s => s.Name == area && s.Paused, ct)) throw new RuleViolation(area + "_paused");
    }
}
