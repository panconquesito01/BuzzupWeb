namespace BuzzUp.Application;
public enum NotificationSignal { Ready, Changed, Reconnecting }
public interface INotificationEvents
{
    IAsyncEnumerable<NotificationSignal> Subscribe(Guid accountId,CancellationToken ct);
}
public interface INotificationStreamSession
{
    Task<bool> IsValidAsync(Guid accountId,string? securityStamp,Guid? sessionId,CancellationToken ct);
}
