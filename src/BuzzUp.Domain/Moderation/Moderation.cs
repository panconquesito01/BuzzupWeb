using BuzzUp.Domain.Common;
namespace BuzzUp.Domain.Moderation;

public enum TargetKind { Post, Comment, Profile }
public enum ReportReason { Illegal, MinorSafety, Harassment, SexualContent, Violence, Impersonation, Spam, Other }
public enum ReportStatus { Open, Actioned, Dismissed }

public sealed class Report
{
    private Report() { }
    public Guid Id { get; private set; }
    public Guid ReporterId { get; private set; }
    public TargetKind TargetKind { get; private set; }
    public Guid TargetId { get; private set; }
    public ReportReason Reason { get; private set; }
    public string Details { get; private set; } = "";
    public ReportStatus Status { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }
    public DateTimeOffset? ResolvedAt { get; private set; }

    public static Report Create(Guid reporter, TargetKind kind, Guid target, ReportReason reason, string? details, DateTimeOffset now)
    {
        if (reporter == Guid.Empty || target == Guid.Empty || !Enum.IsDefined(kind) || !Enum.IsDefined(reason))
            throw new RuleViolation("report_invalid");
        return new() { Id = Guid.CreateVersion7(), ReporterId = reporter, TargetKind = kind, TargetId = target, Reason = reason,
            Details = TextRules.Limited(details ?? "", 1000, "report_details_invalid"), Status = ReportStatus.Open, CreatedAt = now };
    }
    public void Resolve(ReportStatus status, DateTimeOffset now) { Status = status; ResolvedAt = now; }
}

/// <summary>Append-only record of every moderation decision.</summary>
public sealed record ModerationEntry(Guid Id, Guid ModeratorId, string Action, TargetKind? TargetKind, Guid? TargetId, string Note, DateTimeOffset CreatedAt);
public sealed record AccountBlock(Guid BlockerId, Guid BlockedId, DateTimeOffset CreatedAt);

public sealed class SiteSwitch
{
    public const string Registration = "registration", Uploads = "uploads", Publishing = "publishing";
    public static readonly string[] All = [Registration, Uploads, Publishing];
    public string Name { get; set; } = "";
    public bool Paused { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}
