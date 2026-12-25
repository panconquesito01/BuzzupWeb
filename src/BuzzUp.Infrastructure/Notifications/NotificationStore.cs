using System.Text;
using System.Text.Json;
using BuzzUp.Application;
using BuzzUp.Domain.Common;
using BuzzUp.Domain.Notifications;
using BuzzUp.Domain.Publishing;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
namespace BuzzUp.Infrastructure.Notifications;
public sealed class NotificationStore(BuzzUpDbContext db,SocialStore social,Visibility visible,IClock clock):INotificationStore
{
    private IQueryable<SocialNotification> Visible(Guid actor)
    {
        var people=visible.Profiles(actor);var comments=visible.Comments(actor);
        return db.Notifications.AsNoTracking().Where(n=>n.RecipientId==actor
        && people.Any(p=>p.Id==n.ActorId)
        && (n.Kind==NotificationKind.Follow
            ? db.Follows.Any(f=>f.FollowerId==n.ActorId&&f.FolloweeId==actor)
            : social.Eligible(actor).Any(p=>p.Id==n.PostId)
              && (n.CommentId==null || comments.Any(r=>r.Id==n.CommentId))
              && (n.Kind!=NotificationKind.PostLike || db.Likes.Any(l=>l.PostId==n.PostId&&l.AccountId==n.ActorId))
              && (n.Kind!=NotificationKind.CommentLike || db.CommentLikes.Any(l=>l.CommentId==n.CommentId&&l.AccountId==n.ActorId))
              && (n.Kind!=NotificationKind.Repost || db.Reposts.Any(r=>r.PostId==n.PostId&&r.AccountId==n.ActorId)
                  && db.Posts.Any(p=>p.Id==n.PostId&&p.Audience==PostAudience.Public))));
    }
    private sealed record Cursor(Guid Actor,bool Unread,DateTimeOffset At,Guid Id);
    public async Task<NotificationPage> ReadAsync(Guid actor,bool unreadOnly,string? cursor,CancellationToken ct)
    {
        var visible=Visible(actor);var unread=await visible.CountAsync(n=>n.ReadAt==null,ct);
        var q=unreadOnly?visible.Where(n=>n.ReadAt==null):visible;
        if(!string.IsNullOrWhiteSpace(cursor)) {
            Cursor c;
            try { if(cursor.Length>2048)throw new FormatException();c=JsonSerializer.Deserialize<Cursor>(Encoding.UTF8.GetString(Convert.FromBase64String(cursor)))??throw new FormatException(); }
            catch(Exception e)when(e is FormatException or JsonException){throw new RuleViolation("cursor_invalid");}
            if(c.Actor!=actor||c.Unread!=unreadOnly||c.At.Offset!=TimeSpan.Zero)throw new RuleViolation("cursor_invalid");
            q=q.Where(n=>n.CreatedAt<c.At||n.CreatedAt==c.At&&n.Id.CompareTo(c.Id)<0);
        }
        var rows=await (from n in q join p in db.Profiles on n.ActorId equals p.Id orderby n.CreatedAt descending,n.Id descending
            select new NotificationView(n.Id,n.Kind.ToString(),p.Id,p.Username,p.ShowRealName?p.FirstName+" "+p.LastName:p.Username,
                p.AvatarId==null?null:"/api/v1/media/"+p.AvatarId+(db.MediaAssets.Any(m=>m.Id==p.AvatarId&&m.Kind==BuzzUp.Domain.Media.MediaKind.Gif)?"?animated=1":""),
                n.PostId,n.CommentId,n.CreatedAt,n.ReadAt!=null)).Take(21).ToListAsync(ct);
        string? next=null;if(rows.Count>20){rows.RemoveAt(20);var last=rows[^1];next=Convert.ToBase64String(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(new Cursor(actor,unreadOnly,last.CreatedAt,last.Id))));}
        return new(rows,next,unread,await db.Users.Where(u=>u.Id==actor).Select(u=>u.InAppNotifications).SingleAsync(ct));
    }
    public async Task MarkReadAsync(Guid actor,Guid id,CancellationToken ct)
    {
        if(!await Visible(actor).AnyAsync(n=>n.Id==id,ct))throw new RuleViolation("notification_unavailable");
        await db.Notifications.Where(n=>n.RecipientId==actor&&n.Id==id&&n.ReadAt==null).ExecuteUpdateAsync(p=>p.SetProperty(n=>n.ReadAt,clock.UtcNow),ct);
    }
    public async Task MarkAllReadAsync(Guid actor,CancellationToken ct) =>
        await Visible(actor).Where(n=>n.ReadAt==null).ExecuteUpdateAsync(p=>p.SetProperty(n=>n.ReadAt,clock.UtcNow),ct);
    public async Task SetEnabledAsync(Guid actor,bool value,CancellationToken ct) =>
        await db.Users.Where(u=>u.Id==actor).ExecuteUpdateAsync(p=>p.SetProperty(u=>u.InAppNotifications,value),ct);
}
