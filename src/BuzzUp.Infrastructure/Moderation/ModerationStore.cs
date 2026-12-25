using BuzzUp.Application;
using BuzzUp.Domain.Common;
using BuzzUp.Domain.Media;
using BuzzUp.Domain.Moderation;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
namespace BuzzUp.Infrastructure.Moderation;

public sealed class ModerationStore(BuzzUpDbContext db, IClock clock) : IModeration
{
    private sealed record Cursor(DateTimeOffset At, Guid Id);
    private static bool IsModerator(string role) => role is "moderator" or "admin";

    public async Task<string?> DenialAsync(Guid actor, CancellationToken ct)
    {
        var account = await db.Users.AsNoTracking().Where(u => u.Id == actor).Select(u => new { u.Role, u.Status, u.TwoFactorEnabled }).SingleOrDefaultAsync(ct);
        return account is null || account.Status != AccountStatus.Active || !IsModerator(account.Role) ? "moderator_required"
            : account.TwoFactorEnabled ? null : "moderator_two_factor_required";
    }

    public async Task<ReportPage> ReportsAsync(string? cursor, CancellationToken ct)
    {
        var open = db.Reports.AsNoTracking().Where(r => r.Status == ReportStatus.Open);
        if (!string.IsNullOrWhiteSpace(cursor))
        {
            var c = PageCursor.Read<Cursor>(cursor); PageCursor.Utc(c.At);
            open = open.Where(r => r.CreatedAt > c.At || (r.CreatedAt == c.At && r.Id.CompareTo(c.Id) > 0));
        }
        var rows = await open.OrderBy(r => r.CreatedAt).ThenBy(r => r.Id).Take(21).ToListAsync(ct);
        string? next = null;
        if (rows.Count > 20) { rows.RemoveAt(20); next = PageCursor.Write(new Cursor(rows[^1].CreatedAt, rows[^1].Id)); }
        var items = new List<ReportView>();
        foreach (var r in rows) items.Add(await DescribeAsync(r, ct));
        return new(items, next);
    }

    private async Task<ReportView> DescribeAsync(Report r, CancellationToken ct)
    {
        var count = await db.Reports.CountAsync(x => x.Status == ReportStatus.Open && x.TargetKind == r.TargetKind && x.TargetId == r.TargetId, ct);
        var post = r.TargetKind == TargetKind.Post ? await db.Posts.AsNoTracking().SingleOrDefaultAsync(p => p.Id == r.TargetId, ct) : null;
        var comment = r.TargetKind == TargetKind.Comment ? await db.Replies.AsNoTracking().SingleOrDefaultAsync(p => p.Id == r.TargetId, ct) : null;
        var authorId = post?.AuthorId ?? comment?.AuthorId ?? r.TargetId;
        var author = await (from p in db.Profiles join u in db.Users on p.Id equals u.Id where p.Id == authorId select new { p.Username, p.Bio, u.Status }).SingleOrDefaultAsync(ct);
        var links = r.TargetKind switch {
            TargetKind.Post => db.PostAttachments.Where(a => a.PostId == r.TargetId).Select(a => new { a.MediaId, a.Position }),
            _ => db.CommentAttachments.Where(a => a.CommentId == r.TargetId).Select(a => new { a.MediaId, a.Position }) };
        var media = await (from l in links join a in db.MediaAssets on l.MediaId equals a.Id orderby l.Position select a).AsNoTracking().ToListAsync(ct);
        return new(r.Id, r.TargetKind.ToString(), r.TargetId, r.Reason.ToString(), r.Details, r.CreatedAt, count, authorId, author?.Username, author?.Status,
            post?.Title, post?.Body ?? comment?.Body ?? author?.Bio, post?.Id ?? comment?.PostId,
            post is not null ? post.Unavailable : comment is not null ? comment.Removed || comment.ModerationHidden : author?.Status != AccountStatus.Active,
            media.Select(MediaService.View).ToList());
    }

    public async Task ExecuteAsync(Guid actor, ModerationCommand command, CancellationToken ct)
    {
        var note = TextRules.Required(command.Note, 1000, "moderation_note_required");
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var status = ReportStatus.Actioned;
        switch (command.Action)
        {
            case "remove": case "restore": await SetHiddenAsync(command, command.Action == "remove", ct); break;
            case "suspend": case "reactivate": await SetSuspendedAsync(actor, command, command.Action == "suspend", ct); break;
            case "dismiss": status = ReportStatus.Dismissed; break;
            default: throw new RuleViolation("moderation_action_invalid");
        }
        if (command.Action is not ("restore" or "reactivate"))
            foreach (var report in await db.Reports.Where(r => r.Status == ReportStatus.Open && r.TargetKind == command.TargetKind && r.TargetId == command.TargetId).ToListAsync(ct))
                report.Resolve(status, clock.UtcNow);
        db.ModerationLog.Add(new(Guid.CreateVersion7(), actor, command.Action, command.TargetKind, command.TargetId, note, clock.UtcNow));
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateConcurrencyException) { throw new RuleViolation("post_changed"); }
        await transaction.CommitAsync(ct);
    }

    private async Task SetHiddenAsync(ModerationCommand command, bool hidden, CancellationToken ct)
    {
        if (command.TargetKind == TargetKind.Post) (await db.Posts.SingleOrDefaultAsync(p => p.Id == command.TargetId, ct) ?? throw new RuleViolation("post_unavailable")).SetModerationHidden(hidden);
        else if (command.TargetKind == TargetKind.Comment) (await db.Replies.SingleOrDefaultAsync(r => r.Id == command.TargetId, ct) ?? throw new RuleViolation("comment_unavailable")).SetModerationHidden(hidden);
        else throw new RuleViolation("moderation_action_invalid");
    }

    /// <summary>Accepts the content or the profile: suspending from a report must not require looking up its author.</summary>
    private async Task SetSuspendedAsync(Guid actor, ModerationCommand command, bool suspend, CancellationToken ct)
    {
        var id = command.TargetKind switch {
            TargetKind.Post => await db.Posts.Where(p => p.Id == command.TargetId).Select(p => p.AuthorId).SingleOrDefaultAsync(ct),
            TargetKind.Comment => await db.Replies.Where(r => r.Id == command.TargetId).Select(r => r.AuthorId).SingleOrDefaultAsync(ct),
            _ => command.TargetId };
        var account = await db.Users.SingleOrDefaultAsync(u => u.Id == id, ct) ?? throw new RuleViolation("profile_unavailable");
        if (id == actor || IsModerator(account.Role)) throw new RuleViolation("moderator_protected");
        if (account.Status is not (AccountStatus.Active or AccountStatus.Suspended or AccountStatus.DeletionPending) || !suspend && account.Status != AccountStatus.Suspended) throw new RuleViolation("moderation_action_invalid");
        account.Status = suspend ? AccountStatus.Suspended : AccountStatus.Active;
        account.SecurityStamp = Guid.NewGuid().ToString(); account.UpdatedAt = clock.UtcNow;
        await db.Sessions.Where(s => s.AccountId == id).ExecuteDeleteAsync(ct);
    }

    public async Task<IReadOnlyList<ModerationLogView>> LogAsync(CancellationToken ct) =>
        await (from e in db.ModerationLog.AsNoTracking() orderby e.CreatedAt descending, e.Id descending
               select new ModerationLogView(e.Id, db.Profiles.Where(p => p.Id == e.ModeratorId).Select(p => p.Username).FirstOrDefault(), e.Action, e.TargetKind == null ? null : e.TargetKind.ToString(), e.TargetId, e.Note, e.CreatedAt)).Take(50).ToListAsync(ct);

    public async Task<IReadOnlyList<SwitchView>> SwitchesAsync(CancellationToken ct)
    {
        var paused = await db.SiteSwitches.Where(s => s.Paused).Select(s => s.Name).ToListAsync(ct);
        return SiteSwitch.All.Select(n => new SwitchView(n, paused.Contains(n))).ToList();
    }
    public async Task SetSwitchAsync(Guid actor, string name, bool paused, CancellationToken ct)
    {
        if (!SiteSwitch.All.Contains(name)) throw new RuleViolation("moderation_action_invalid");
        var now = clock.UtcNow;
        await db.Database.ExecuteSqlInterpolatedAsync($"""INSERT INTO "SiteSwitches" ("Name", "Paused", "UpdatedAt") VALUES ({name}, {paused}, {now}) ON CONFLICT ("Name") DO UPDATE SET "Paused" = EXCLUDED."Paused", "UpdatedAt" = EXCLUDED."UpdatedAt" """, ct);
        db.ModerationLog.Add(new(Guid.CreateVersion7(), actor, (paused ? "pause:" : "resume:") + name, null, null, "", now));
        await db.SaveChangesAsync(ct);
    }
}
