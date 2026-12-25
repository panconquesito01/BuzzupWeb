using BuzzUp.Domain.Media;
namespace BuzzUp.Application;
public sealed record MediaCrop(double X,double Y,double Width,double Height);
public sealed record MediaView(Guid Id,string Kind,string Url,string? PosterUrl,int Width,int Height,double Duration,string Alt);
public sealed record ProcessedMedia(string StorageKey,string? PosterKey,string MimeType,MediaKind Kind,int Width,int Height,double Duration,long Bytes=0);
public sealed record MediaUsage(int FilesToday,long BytesToday,long AccountBytes,long StorageBytes);
public sealed record MediaDownload(Stream Content,string MimeType,string FileName);
public interface IMediaFiles
{
 Task<ProcessedMedia> ProcessAsync(Stream content, MediaPurpose purpose, CancellationToken ct,MediaCrop? crop=null);
 Task<Stream> OpenAsync(string key,CancellationToken ct);
 Task DeleteAsync(ProcessedMedia media,CancellationToken ct);
 IEnumerable<string> ListOlderThan(DateTimeOffset limit);
 void DeleteOrphan(string key);
 long? FreeBytes();
}
public interface IMediaAssetStore
{
 Task AddAsync(MediaAsset asset,CancellationToken ct);
 Task<MediaUsage> UsageAsync(Guid owner,DateTimeOffset since,CancellationToken ct);
 Task DescribeAsync(Guid id,Guid actor,string alt,CancellationToken ct);
 Task<MediaAsset?> FindAsync(Guid id,CancellationToken ct);
 Task<bool> CanReadAsync(Guid id,Guid? viewer,bool download,CancellationToken ct);
}
