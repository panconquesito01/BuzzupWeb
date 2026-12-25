using BuzzUp.Application;
using BuzzUp.Domain.Publishing;
using BuzzUp.Domain.Media;
using BuzzUp.Infrastructure.Persistence;
namespace BuzzUp.Infrastructure.Discovery;
internal static class CommentProjection
{
    internal static IQueryable<CommentView> Query(BuzzUpDbContext db,IQueryable<Reply> q,IQueryable<Reply> shown,Guid? viewer) => (from r in q join p in db.Profiles on r.AuthorId equals p.Id orderby r.CreatedAt,r.Id let hidden=!shown.Any(s=>s.Id==r.Id) select new CommentView(r.Id,hidden?Guid.Empty:r.AuthorId,hidden?"":p.Username,hidden?"":p.ShowRealName?p.FirstName+" "+p.LastName:p.Username,!hidden&&p.AvatarId!=null?"/api/v1/media/"+p.AvatarId+(db.MediaAssets.Any(m=>m.Id==p.AvatarId&&m.Kind==BuzzUp.Domain.Media.MediaKind.Gif)?"?animated=1":""):null,hidden?"":r.Body,r.CreatedAt,r.EditedAt,r.ParentId,r.Depth,r.Revision,hidden,db.CommentLikes.Count(l=>l.CommentId==r.Id),db.CommentLikes.Any(l=>l.CommentId==r.Id&&l.AccountId==viewer),
    (from link in db.CommentAttachments join asset in db.MediaAssets on link.MediaId equals asset.Id where link.CommentId==r.Id&&!hidden orderby link.Position select new MediaView(asset.Id,asset.Kind==MediaKind.Image?"image":asset.Kind==MediaKind.Gif?"gif":"video","/api/v1/media/"+asset.Id,asset.PosterKey!=null?"/api/v1/media/"+asset.Id+"/poster":null,asset.Width,asset.Height,asset.Duration,asset.Alt)).ToList(),!hidden&&r.AllowDownloads,hidden?null:r.GifId));
}
