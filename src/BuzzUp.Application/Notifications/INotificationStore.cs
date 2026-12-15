namespace BuzzUp.Application;
public sealed record NotificationView(Guid Id,string Kind,Guid ActorId,string Username,string DisplayName,string? AvatarUrl,Guid? PostId,Guid? CommentId,DateTimeOffset CreatedAt,bool IsRead);
public sealed record NotificationPage(IReadOnlyList<NotificationView> Items,string? NextCursor,int UnreadCount,bool Enabled);
public interface INotificationStore
{
    Task<NotificationPage> ReadAsync(Guid actor,bool unreadOnly,string? cursor,CancellationToken ct);
    Task MarkReadAsync(Guid actor,Guid id,CancellationToken ct);
    Task MarkAllReadAsync(Guid actor,CancellationToken ct);
    Task SetEnabledAsync(Guid actor,bool value,CancellationToken ct);
}
