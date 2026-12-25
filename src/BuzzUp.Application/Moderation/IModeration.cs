using BuzzUp.Domain.Moderation;
namespace BuzzUp.Application;

public sealed record CreateReport(TargetKind TargetKind, Guid TargetId, ReportReason Reason, string? Details = null);
public sealed record BlockedAccount(Guid Id, string Username, DateTimeOffset BlockedAt);
public sealed record ReportView(Guid Id, string TargetKind, Guid TargetId, string Reason, string Details, DateTimeOffset CreatedAt, int OpenReports,
    Guid? AuthorId, string? Username, string? AccountStatus, string? Title, string? Body, Guid? PostId, bool Hidden, IReadOnlyList<MediaView> Media);
public sealed record ReportPage(IReadOnlyList<ReportView> Items, string? NextCursor);
public sealed record ModerationCommand(string Action, TargetKind TargetKind, Guid TargetId, string Note);
public sealed record ModerationLogView(Guid Id, string? Moderator, string Action, string? TargetKind, Guid? TargetId, string Note, DateTimeOffset CreatedAt);
public sealed record SwitchView(string Name, bool Paused);

public interface ISafety
{
    Task ReportAsync(Guid actor, CreateReport request, CancellationToken ct);
    Task SetBlockAsync(Guid actor, Guid target, bool value, CancellationToken ct);
    Task<IReadOnlyList<BlockedAccount>> BlockedAsync(Guid actor, CancellationToken ct);
    Task RequireOpenAsync(string area, CancellationToken ct);
}
public interface IModeration
{
    /// <summary>Null when the account may moderate; otherwise the reason it may not.</summary>
    Task<string?> DenialAsync(Guid actor, CancellationToken ct);
    Task<ReportPage> ReportsAsync(string? cursor, CancellationToken ct);
    Task ExecuteAsync(Guid actor, ModerationCommand command, CancellationToken ct);
    Task<IReadOnlyList<ModerationLogView>> LogAsync(CancellationToken ct);
    Task<IReadOnlyList<SwitchView>> SwitchesAsync(CancellationToken ct);
    Task SetSwitchAsync(Guid actor, string name, bool paused, CancellationToken ct);
}
