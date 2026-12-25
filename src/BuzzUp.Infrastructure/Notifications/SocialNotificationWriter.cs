using BuzzUp.Domain.Notifications;
using BuzzUp.Domain.Publishing;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
namespace BuzzUp.Infrastructure.Notifications;
// Stages activity alongside its source mutation; the caller commits both with one SaveChanges.
public sealed class SocialNotificationWriter(BuzzUpDbContext db)
{
    public async Task StageAsync(NotificationKind kind,Guid recipient,Guid actor,Guid entity,Guid? post,Guid? comment,DateTimeOffset at,CancellationToken ct)
    {
        if(recipient==actor || !await db.Users.AnyAsync(u=>u.Id==recipient&&u.InAppNotifications&&u.Status==AccountStatus.Active,ct)
            || await db.Blocks.AnyAsync(b=>b.BlockerId==recipient&&b.BlockedId==actor||b.BlockerId==actor&&b.BlockedId==recipient,ct))return;
        if(db.Notifications.Local.Any(n=>n.RecipientId==recipient&&n.ActorId==actor&&n.Kind==kind&&n.EntityId==entity) ||
           await db.Notifications.AnyAsync(n=>n.RecipientId==recipient&&n.ActorId==actor&&n.Kind==kind&&n.EntityId==entity,ct))return;
        var item=SocialNotification.Create(recipient,actor,kind,entity,post,comment,at);
        if(item is not null)db.Notifications.Add(item);
    }
    public async Task PostAsync(NotificationKind kind,Guid post,Guid actor,DateTimeOffset at,CancellationToken ct)
    {
        var recipient=await db.Posts.Where(p=>p.Id==post&&!p.IsSample).Select(p=>(Guid?)p.AuthorId).SingleOrDefaultAsync(ct);
        if(recipient.HasValue)await StageAsync(kind,recipient.Value,actor,post,post,null,at,ct);
    }
    public async Task CommentAsync(Reply comment,CancellationToken ct)
    {
        var owner=await db.Posts.Where(p=>p.Id==comment.PostId&&!p.IsSample).Select(p=>(Guid?)p.AuthorId).SingleOrDefaultAsync(ct);
        if(owner is Guid author)await StageAsync(NotificationKind.Comment,author,comment.AuthorId,comment.Id,comment.PostId,comment.Id,comment.CreatedAt,ct);
        if(comment.ParentId is Guid parent){var recipient=await db.Replies.Where(r=>r.Id==parent).Select(r=>(Guid?)r.AuthorId).SingleOrDefaultAsync(ct);
            if(recipient is Guid target&&recipient!=owner)await StageAsync(NotificationKind.Reply,target,comment.AuthorId,comment.Id,comment.PostId,comment.Id,comment.CreatedAt,ct);}
    }
    public async Task CommentLikeAsync(Guid comment,Guid actor,DateTimeOffset at,CancellationToken ct)
    {
        var target=await db.Replies.Where(r=>r.Id==comment).Select(r=>new{r.AuthorId,r.PostId}).SingleAsync(ct);
        await StageAsync(NotificationKind.CommentLike,target.AuthorId,actor,comment,target.PostId,comment,at,ct);
    }
}
