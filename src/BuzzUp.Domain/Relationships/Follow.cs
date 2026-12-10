using BuzzUp.Domain.Common;

namespace BuzzUp.Domain.Relationships;

public sealed record Follow
{
    private Follow() { }
    public Guid FollowerId { get; private set; }
    public Guid FolloweeId { get; private set; }
    public static Follow Create(Guid followerId, Guid followeeId)
    {
        if (followerId == followeeId) throw new RuleViolation("cannot_follow_self");
        return new() { FollowerId = followerId, FolloweeId = followeeId };
    }
}
