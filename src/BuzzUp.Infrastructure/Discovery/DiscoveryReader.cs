using BuzzUp.Application;
using BuzzUp.Domain.Common;
using BuzzUp.Domain.Publishing;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
namespace BuzzUp.Infrastructure.Discovery;
public sealed class DiscoveryReader(BuzzUpDbContext db,SocialStore social,PostUseCases posts,IClock clock,Visibility visible):IDiscoveryReader
{
    private IQueryable<Post> PublicPosts => visible.Posts(null).Where(p=>!p.IsSample&&p.Audience==PostAudience.Public);
    private IQueryable<TrendLabel> CategoryRanks(DateTimeOffset since)=>PublicPosts.Where(p=>p.CreatedAt>=since&&p.ProfileChange=="").GroupBy(p=>p.Topic).Select(g=>new TrendLabel{Name=g.Key,Posts=g.Count(),Authors=g.Select(p=>p.AuthorId).Distinct().Count()});
    public async Task<DiscoverySnapshot> TrendingAsync(CancellationToken ct)
    {
        var until=clock.UtcNow;var since=until.AddHours(-24);
        var categories=await CategoryRanks(since).OrderByDescending(x=>x.Authors).ThenByDescending(x=>x.Posts).ThenBy(x=>x.Name).Take(10).ToListAsync(ct);
        var tags=await HashtagsAsync(null,ct);
        var gifUses=PublicPosts.Where(p=>p.GifId!=null&&p.CreatedAt>=since).Select(p=>new{Id=p.GifId!,Author=p.AuthorId,Use=p.Id})
            .Concat(from r in visible.Comments(null) join p in PublicPosts on r.PostId equals p.Id where r.GifId!=null&&r.CreatedAt>=since select new{Id=r.GifId!,Author=r.AuthorId,Use=r.Id});
        var gifs=await gifUses.GroupBy(x=>x.Id).Select(g=>new TrendGif{Id=g.Key,Uses=g.Count(),Authors=g.Select(x=>x.Author).Distinct().Count()}).OrderByDescending(x=>x.Authors).ThenByDescending(x=>x.Uses).ThenBy(x=>x.Id).Take(20).ToListAsync(ct);
        return new(categories,tags,gifs,since,until);
    }
    public async Task<CategoryPage> CategoriesAsync(string? query,int offset,CancellationToken ct)
    {
        if(offset<0||offset>100000||(query?.Length??0)>50)throw new RuleViolation("query_invalid");
        var ranks=PublicPosts.Where(p=>p.ProfileChange=="").GroupBy(p=>p.Topic).Select(g=>new TrendLabel{Name=g.Key,Posts=g.Count(),Authors=g.Select(p=>p.AuthorId).Distinct().Count()});
        if(!string.IsNullOrWhiteSpace(query)){var term=query.Trim().ToLowerInvariant();ranks=ranks.Where(x=>x.Name.Contains(term));}
        var rows=await ranks.OrderByDescending(x=>x.Authors).ThenByDescending(x=>x.Posts).ThenBy(x=>x.Name).Skip(offset).Take(31).ToListAsync(ct);
        int? next=null;if(rows.Count>30){rows.RemoveAt(30);next=offset+30;}return new(rows,next);
    }
    public async Task<IReadOnlyList<TrendLabel>> HashtagsAsync(string? query,CancellationToken ct)
    {
        if((query?.Length??0)>50)throw new RuleViolation("query_invalid");var since=clock.UtcNow.AddHours(-24);var term=(query??"").TrimStart('#').ToLowerInvariant();
        return await(from tag in db.PostTags join post in PublicPosts on tag.PostId equals post.Id where post.CreatedAt>=since&&tag.Tag.StartsWith(term) group post by tag.Tag into g select new TrendLabel{Name=g.Key,Posts=g.Count(),Authors=g.Select(p=>p.AuthorId).Distinct().Count()}).OrderByDescending(x=>x.Authors).ThenByDescending(x=>x.Posts).ThenBy(x=>x.Name).Take(10).ToListAsync(ct);
    }
    public async Task<IReadOnlyList<PublicProfile>> PeopleAsync(string query,Guid? viewer,CancellationToken ct)
    {
        if(query.Length>100)throw new RuleViolation("query_too_long");var term=query.Trim().TrimStart('@').ToLowerInvariant();if(term.Length==0)return [];
        return await social.PublicProfiles(visible.Profiles(viewer).Where(p=>p.Username.Contains(term)).OrderBy(p=>p.Username).Take(20),viewer).ToListAsync(ct);
    }
    public async Task<CommentView> CommentAsync(Guid id,Guid postId,Guid? viewer,CancellationToken ct)
    {
        var row=await db.Replies.AsNoTracking().SingleOrDefaultAsync(x=>x.Id==id,ct)??throw new RuleViolation("comment_unavailable");
        if(row.PostId!=postId)throw new RuleViolation("comment_unavailable");
        await posts.RequireAccessAsync(row.PostId,viewer,ct);
        return await CommentProjection.Query(db,db.Replies.Where(x=>x.Id==id),visible.Comments(viewer),viewer).SingleAsync(ct);
    }
}
