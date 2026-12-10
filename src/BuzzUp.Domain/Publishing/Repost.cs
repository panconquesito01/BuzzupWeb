namespace BuzzUp.Domain.Publishing;
public sealed record Repost(Guid AccountId, Guid PostId, DateTimeOffset CreatedAt);
public sealed record CommentLike(Guid CommentId, Guid AccountId);
