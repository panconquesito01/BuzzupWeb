namespace BuzzUp.Domain.Notifications;
public enum NotificationKind { Follow, PostLike, Comment, Reply, CommentLike, Repost }
public sealed class SocialNotification
{
    private SocialNotification() { }
    public Guid Id { get; private set; }
    public Guid RecipientId { get; private set; }
    public Guid ActorId { get; private set; }
    public NotificationKind Kind { get; private set; }
    public Guid EntityId { get; private set; }
    public Guid? PostId { get; private set; }
    public Guid? CommentId { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }
    public DateTimeOffset? ReadAt { get; private set; }
    public static SocialNotification? Create(Guid recipient, Guid actor, NotificationKind kind, Guid entity,
        Guid? post, Guid? comment, DateTimeOffset now) => recipient == actor ? null : new()
        { Id=Guid.CreateVersion7(),RecipientId=recipient,ActorId=actor,Kind=kind,EntityId=entity,PostId=post,CommentId=comment,CreatedAt=now };
}
