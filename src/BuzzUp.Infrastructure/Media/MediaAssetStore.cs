using BuzzUp.Application;
using BuzzUp.Domain.Media;
using BuzzUp.Domain.Publishing;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
namespace BuzzUp.Infrastructure.Media;
public sealed class MediaAssetStore(BuzzUpDbContext db,Visibility visible,IClock clock):IMediaAssetStore
{
 public async Task AddAsync(MediaAsset asset,CancellationToken ct){db.MediaAssets.Add(asset);await db.SaveChangesAsync(ct);}
 public async Task DescribeAsync(Guid id,Guid actor,string alt,CancellationToken ct){var a=await db.MediaAssets.SingleOrDefaultAsync(x=>x.Id==id,ct)??throw new BuzzUp.Domain.Common.RuleViolation("media_unavailable");a.Describe(actor,alt);
  // Readers of a published post must notice that its description changed.
  var post=await (from link in db.PostAttachments join p in db.Posts on link.PostId equals p.Id where link.MediaId==id select p).SingleOrDefaultAsync(ct);post?.MediaDescribed(actor,clock.UtcNow);
  try{await db.SaveChangesAsync(ct);}catch(DbUpdateConcurrencyException){throw new BuzzUp.Domain.Common.RuleViolation("post_changed");}}
 public Task<MediaAsset?> FindAsync(Guid id,CancellationToken ct)=>db.MediaAssets.AsNoTracking().SingleOrDefaultAsync(a=>a.Id==id,ct);
 public async Task<bool> CanReadAsync(Guid id,Guid? viewer,bool download,CancellationToken ct)
 {
  var a=await db.MediaAssets.AsNoTracking().SingleOrDefaultAsync(a=>a.Id==id,ct);if(a is null)return false;
  if(a.OwnerId==viewer)return true;
  if(!download && await visible.Profiles(viewer).AnyAsync(p=>p.AvatarId==id||p.CoverId==id,ct))return true;
  var posts=visible.Posts(viewer);
  if(await posts.AnyAsync(p=>(!download||p.AllowDownloads)&&db.PostAttachments.Any(l=>l.MediaId==id&&l.PostId==p.Id),ct))return true;
  if(await visible.Comments(viewer).AnyAsync(r=>(!download||r.AllowDownloads)&&db.CommentAttachments.Any(l=>l.MediaId==id&&l.CommentId==r.Id)&&posts.Any(p=>p.Id==r.PostId),ct))return true;
  // Moderators review reported files, including those already hidden.
  return !download&&viewer is not null&&await db.Users.AnyAsync(u=>u.Id==viewer&&u.Status==AccountStatus.Active&&u.TwoFactorEnabled&&(u.Role=="moderator"||u.Role=="admin"),ct);
 }
 public async Task<MediaUsage> UsageAsync(Guid owner,DateTimeOffset since,CancellationToken ct)=>new(
  await db.MediaAssets.CountAsync(a=>a.OwnerId==owner&&a.CreatedAt>=since,ct),
  await db.MediaAssets.Where(a=>a.OwnerId==owner&&a.CreatedAt>=since).SumAsync(a=>a.Bytes,ct),
  await db.MediaAssets.Where(a=>a.OwnerId==owner).SumAsync(a=>a.Bytes,ct),
  await db.MediaAssets.SumAsync(a=>a.Bytes,ct));
}
