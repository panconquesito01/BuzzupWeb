using System.Text;
using System.Text.Json;
using BuzzUp.Application;
using BuzzUp.Domain.Common;
using BuzzUp.Domain.Publishing;
using BuzzUp.Domain.Media;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;
namespace BuzzUp.Infrastructure.Conversations;
public sealed class ConversationStore(BuzzUpDbContext db,BuzzUp.Infrastructure.Notifications.SocialNotificationWriter notifications,IClock clock):IConversationStore
{
 public Task<Reply?> FindAsync(Guid id,CancellationToken ct)=>db.Replies.SingleOrDefaultAsync(r=>r.Id==id,ct);
 public Task<Reply?> FindRequestAsync(Guid actor,Guid request,CancellationToken ct)=>db.Replies.SingleOrDefaultAsync(r=>r.AuthorId==actor&&r.RequestId==request,ct);
 public async Task<IReadOnlyList<Guid>> MediaIdsAsync(Guid id,CancellationToken ct)=>await db.CommentAttachments.AsNoTracking().Where(a=>a.CommentId==id).OrderBy(a=>a.Position).Select(a=>a.MediaId).ToListAsync(ct);
 public async Task AddAsync(Reply c,IReadOnlyList<Guid> ids,CancellationToken ct)
 {
  db.Replies.Add(c);db.CommentAttachments.AddRange(ids.Select((id,i)=>new CommentAttachment(c.Id,id,i)));
  await notifications.CommentAsync(c,ct);
  try{await db.SaveChangesAsync(ct);}catch(DbUpdateException e)when(e.InnerException is PostgresException{SqlState:"23505"}){db.ChangeTracker.Clear();var prior=await FindRequestAsync(c.AuthorId,c.RequestId,ct);if(prior is null||prior.Body!=c.Body||prior.ParentId!=c.ParentId||prior.PostId!=c.PostId||prior.GifId!=c.GifId||prior.AllowDownloads!=c.AllowDownloads||!(await MediaIdsAsync(prior.Id,ct)).SequenceEqual(ids))throw new RuleViolation("idempotency_conflict");}
 }
 public async Task SaveAsync(CancellationToken ct){try{await db.SaveChangesAsync(ct);}catch(DbUpdateConcurrencyException){throw new RuleViolation("comment_changed");}}
 private sealed record Cursor(Guid Post,DateTimeOffset At,Guid Id);
 public async Task<CommentPage> ReadAsync(Guid post,Guid? viewer,string? cursor,CancellationToken ct)
 {
  var q=db.Replies.AsNoTracking().Where(r=>r.PostId==post);
  if(!string.IsNullOrWhiteSpace(cursor)){Cursor c;try{c=JsonSerializer.Deserialize<Cursor>(Encoding.UTF8.GetString(Convert.FromBase64String(cursor)))??throw new FormatException();}catch(Exception e)when(e is FormatException or JsonException){throw new RuleViolation("cursor_invalid");}if(c.Post!=post)throw new RuleViolation("cursor_invalid");q=q.Where(r=>r.CreatedAt>c.At||r.CreatedAt==c.At&&r.Id.CompareTo(c.Id)>0);}
  var items=await BuzzUp.Infrastructure.Discovery.CommentProjection.Query(db,q,viewer).Take(51).ToListAsync(ct);
  string? next=null;if(items.Count>50){items.RemoveAt(50);var last=items[^1];next=Convert.ToBase64String(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(new Cursor(post,last.CreatedAt,last.Id))));}return new(items,next);
 }
 public async Task SetLikeAsync(Guid id,Guid actor,bool value,CancellationToken ct){if(!value){await db.CommentLikes.Where(x=>x.CommentId==id&&x.AccountId==actor).ExecuteDeleteAsync(ct);return;}if(await db.CommentLikes.AnyAsync(x=>x.CommentId==id&&x.AccountId==actor,ct))return;db.CommentLikes.Add(new(id,actor));await notifications.CommentLikeAsync(id,actor,clock.UtcNow,ct);await SaveRelationAsync(ct);}
 public async Task SetRepostAsync(Guid id,Guid actor,bool value,DateTimeOffset now,CancellationToken ct){if(!value){await db.Reposts.Where(x=>x.PostId==id&&x.AccountId==actor).ExecuteDeleteAsync(ct);return;}if(await db.Reposts.AnyAsync(x=>x.PostId==id&&x.AccountId==actor,ct))return;db.Reposts.Add(new(actor,id,now));await notifications.PostAsync(BuzzUp.Domain.Notifications.NotificationKind.Repost,id,actor,now,ct);await SaveRelationAsync(ct);}
 private async Task SaveRelationAsync(CancellationToken ct){try{await db.SaveChangesAsync(ct);}catch(DbUpdateException e)when(e.InnerException is PostgresException{SqlState:"23505"}){db.ChangeTracker.Clear();}}
}
