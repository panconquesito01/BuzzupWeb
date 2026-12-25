using BuzzUp.Domain.Common;
namespace BuzzUp.Domain.Media;
public enum MediaKind { Image, Video, Gif }
public enum MediaPurpose { Post, Avatar, Cover, Comment }
public sealed class MediaAsset
{
 public Guid Id { get; private set; }
 public Guid OwnerId { get; private set; }
 public MediaKind Kind { get; private set; }
 public MediaPurpose Purpose { get; private set; }
 public string StorageKey { get; private set; } = "";
 public string? PosterKey { get; private set; }
 public string MimeType { get; private set; } = "";
 public int Width { get; private set; }
 public int Height { get; private set; }
 public double Duration { get; private set; }
 public string Alt { get; private set; } = "";
 public DateTimeOffset CreatedAt { get; private set; }
 public long Bytes { get; private set; }
 public void Describe(Guid actor,string alt){if(actor!=OwnerId)throw new RuleViolation("not_owner");Alt=TextRules.Limited(alt,500,"media_invalid");}
 private MediaAsset() { }
 public static MediaAsset Create(Guid id, Guid owner, MediaKind kind, MediaPurpose purpose, string key, string? poster, string mime, int width, int height, double duration, string alt, DateTimeOffset now, long bytes = 0)
 {
  if (owner == Guid.Empty || !Enum.IsDefined(kind) || !Enum.IsDefined(purpose) || (purpose is MediaPurpose.Avatar or MediaPurpose.Cover && kind == MediaKind.Video)) throw new RuleViolation("media_invalid");
  if (width <= 0 || height <= 0 || duration < 0 || duration > 180 || !double.IsFinite(duration) || alt.Length > 500) throw new RuleViolation("media_invalid");
  return new() { Id=id, OwnerId=owner, Kind=kind, Purpose=purpose, StorageKey=key, PosterKey=poster, MimeType=mime, Width=width, Height=height, Duration=duration, Alt=alt.Trim(), CreatedAt=now, Bytes=bytes };
 }
}
public sealed record PostAttachment(Guid PostId, Guid MediaId, int Position);

public sealed record CommentAttachment(Guid CommentId, Guid MediaId, int Position);
