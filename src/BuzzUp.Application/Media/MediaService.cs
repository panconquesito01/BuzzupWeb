using BuzzUp.Domain.Common;
using BuzzUp.Domain.Media;
namespace BuzzUp.Application;
public sealed class MediaService(IMediaAssetStore store,IMediaFiles files,IClock clock,UsageLimits limits)
{
 /// <summary>Checked before reading the file, so a rejected upload costs almost nothing.</summary>
 public async Task RequireCapacityAsync(Guid actor,CancellationToken ct)
 {
  var usage=await store.UsageAsync(actor,clock.UtcNow.AddDays(-1),ct);
  if(usage.FilesToday>=limits.FilesPerDay||usage.BytesToday>=limits.BytesPerDay)throw new RuleViolation("media_daily_quota");
  if(usage.AccountBytes>=limits.BytesPerAccount)throw new RuleViolation("media_account_quota");
  if(usage.StorageBytes>=limits.StorageBytes||files.FreeBytes()<limits.MinimumFreeBytes)throw new RuleViolation("media_storage_full");
 }
 public async Task<MediaView> UploadAsync(Guid actor,MediaPurpose purpose,string alt,Stream input,CancellationToken ct,MediaCrop? crop=null)
 {
  if (!Enum.IsDefined(purpose) || alt.Length>500) throw new RuleViolation("media_invalid");
  var result=await files.ProcessAsync(input,purpose,ct,crop);
  var asset=MediaAsset.Create(Guid.CreateVersion7(),actor,result.Kind,purpose,result.StorageKey,result.PosterKey,result.MimeType,result.Width,result.Height,result.Duration,alt,clock.UtcNow,result.Bytes);
  try {await store.AddAsync(asset,ct);} catch {await files.DeleteAsync(result,CancellationToken.None);throw;}
  return View(asset);
 }
 public async Task<MediaDownload> OpenAsync(Guid id,Guid? actor,bool download,bool poster,CancellationToken ct)
 {
  if (!await store.CanReadAsync(id,actor,download,ct)) throw new RuleViolation("media_unavailable");
  var asset=await store.FindAsync(id,ct)??throw new RuleViolation("media_unavailable");
  var key=poster?asset.PosterKey:asset.StorageKey;
  if (key is null) throw new RuleViolation("media_unavailable");
  return new(await files.OpenAsync(key,ct),poster?"image/jpeg":asset.MimeType,$"buzzup-{id:N}{Path.GetExtension(key)}");
 }
 public static MediaView View(MediaAsset a)=>new(a.Id,a.Kind==MediaKind.Image?"image":a.Kind==MediaKind.Gif?"gif":"video",$"/api/v1/media/{a.Id}",a.PosterKey is null?null:$"/api/v1/media/{a.Id}/poster",a.Width,a.Height,a.Duration,a.Alt);
}
