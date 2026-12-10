using BuzzUp.Application;
using BuzzUp.Domain.Media;
using BuzzUp.Domain.Publishing;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
namespace BuzzUp.Infrastructure.Media;
public sealed class MediaAssetStore(BuzzUpDbContext db):IMediaAssetStore
{
 public async Task AddAsync(MediaAsset asset,CancellationToken ct){db.MediaAssets.Add(asset);await db.SaveChangesAsync(ct);}
 public async Task DescribeAsync(Guid id,Guid actor,string alt,CancellationToken ct){var a=await db.MediaAssets.SingleOrDefaultAsync(x=>x.Id==id,ct)??throw new BuzzUp.Domain.Common.RuleViolation("media_unavailable");a.Describe(actor,alt);await db.SaveChangesAsync(ct);}
 public Task<MediaAsset?> FindAsync(Guid id,CancellationToken ct)=>db.MediaAssets.AsNoTracking().SingleOrDefaultAsync(a=>a.Id==id,ct);
 public async Task<bool> CanReadAsync(Guid id,Guid? viewer,bool download,CancellationToken ct)
 {
  var a=await db.MediaAssets.AsNoTracking().SingleOrDefaultAsync(a=>a.Id==id,ct);if(a is null)return false;
  if(a.OwnerId==viewer)return true;
  if(!download && await db.Profiles.AnyAsync(p=>p.AvatarId==id||p.CoverId==id,ct))return true;
  if(await (from link in db.PostAttachments join post in db.Posts on link.PostId equals post.Id
   where link.MediaId==id&&!post.Withdrawn&&post.Category==ContentCategory.General&&(!download||post.AllowDownloads)
   &&(post.Audience==PostAudience.Public||post.AuthorId==viewer||db.Follows.Any(f=>f.FollowerId==viewer&&f.FolloweeId==post.AuthorId)) select link).AnyAsync(ct))return true;
  return await (from link in db.CommentAttachments join reply in db.Replies on link.CommentId equals reply.Id join post in db.Posts on reply.PostId equals post.Id
   where link.MediaId==id&&!reply.Removed&&!post.Withdrawn&&post.Category==ContentCategory.General&&(!download||reply.AllowDownloads)
   &&(post.Audience==PostAudience.Public||post.AuthorId==viewer||db.Follows.Any(f=>f.FollowerId==viewer&&f.FolloweeId==post.AuthorId)) select link).AnyAsync(ct);
 }
}
