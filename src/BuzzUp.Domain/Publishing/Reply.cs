using BuzzUp.Domain.Common;
namespace BuzzUp.Domain.Publishing;
public sealed class Reply
{
 private Reply() { }
 public Guid Id { get; private set; }
 public Guid PostId { get; private set; }
 public Guid AuthorId { get; private set; }
 public Guid RequestId { get; private set; }
 public Guid? ParentId { get; private set; }
 public int Depth { get; private set; }
 public string Body { get; private set; } = "";
 public DateTimeOffset CreatedAt { get; private set; }
 public DateTimeOffset? EditedAt { get; private set; }
 public int Revision { get; private set; } = 1;
 public bool Removed { get; private set; }
 public DateTimeOffset? RemovedAt { get; private set; }
 public bool ModerationHidden { get; private set; }
 public void SetModerationHidden(bool value) { if (ModerationHidden != value) { ModerationHidden = value; Revision++; } }
 public string? GifId { get; private set; }
 public bool HasMedia { get; private set; }
 public bool AllowDownloads { get; private set; }
 public static Reply Create(Guid postId, Guid authorId, string body, DateTimeOffset now) => Create(postId,authorId,Guid.NewGuid(),null,0,body,now);
 public static Reply Create(Guid postId, Guid authorId, Guid requestId, Guid? parent, int depth, string body, DateTimeOffset now, bool hasMedia = false, bool allowDownloads = false, string? gifId = null)
 {
  if(gifId is not null && (gifId.Length is <1 or >100 || !gifId.All(char.IsAsciiLetterOrDigit)))throw new RuleViolation("gif_invalid");
  hasMedia = hasMedia || gifId is not null;
  if (requestId == Guid.Empty || depth is < 0 or > 3) throw new RuleViolation("comment_invalid");
  return new() { Id=Guid.CreateVersion7(), PostId=postId, AuthorId=authorId, RequestId=requestId, ParentId=parent, Depth=depth, Body=hasMedia&&string.IsNullOrWhiteSpace(body)?"":TextRules.Required(body,3000,"reply_body_invalid"), HasMedia=hasMedia, GifId=gifId, AllowDownloads=gifId is null&&hasMedia&&allowDownloads, CreatedAt=now };
 }
 public void Edit(Guid actor, string body, int revision, DateTimeOffset now)
 {
  if (actor != AuthorId) throw new RuleViolation("not_owner");
  if (Removed || ModerationHidden) throw new RuleViolation("comment_unavailable");
  if (revision != Revision) throw new RuleViolation("comment_changed");
  Body=HasMedia&&string.IsNullOrWhiteSpace(body)?"":TextRules.Required(body,3000,"reply_body_invalid");EditedAt=now;Revision++;
 }
 public void Remove(Guid actor, Guid postOwner, DateTimeOffset now)
 {
  if (actor != AuthorId && actor != postOwner) throw new RuleViolation("not_owner");
  Body="";Removed=true;RemovedAt=now;Revision++;
 }
}
