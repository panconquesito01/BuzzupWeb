using System.Text;
using System.Text.Json;
using BuzzUp.Application;
using BuzzUp.Domain.Common;
using BuzzUp.Domain.Profiles;
using BuzzUp.Domain.Media;
using BuzzUp.Domain.Publishing;
using BuzzUp.Domain.Relationships;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace BuzzUp.Infrastructure.Persistence;

public sealed class SocialStore(BuzzUpDbContext db, BuzzUp.Infrastructure.Notifications.SocialNotificationWriter notifications, IClock clock, Visibility visible) : ISocialStore
{
    public Task<MemberProfile?> FindProfileAsync(Guid id, CancellationToken ct) => db.Profiles.SingleOrDefaultAsync(x => x.Id == id, ct);
    public Task<Post?> FindPostAsync(Guid id, CancellationToken ct) => db.Posts.SingleOrDefaultAsync(x => x.Id == id, ct);
    public Task<Post?> FindRequestAsync(Guid authorId, Guid requestId, CancellationToken ct) =>
        db.Posts.SingleOrDefaultAsync(x => x.AuthorId == authorId && x.RequestId == requestId, ct);
    public async Task SaveAsync(CancellationToken ct) { try { await db.SaveChangesAsync(ct); } catch (DbUpdateConcurrencyException) { throw new RuleViolation("post_changed"); } }
    public async Task SaveProfileAsync(CancellationToken ct,IReadOnlyList<ProfilePictureChange>? pictures=null){
      foreach(var change in pictures??[]){var post=Post.Create(change.OwnerId,Guid.CreateVersion7(),"","general",PostAudience.Public,ContentCategory.General,change.At,true);post.MarkProfileChange(change.Kind);var mediaId=change.MediaId;if(await db.PostAttachments.AnyAsync(a=>a.MediaId==mediaId,ct)){var a=await db.MediaAssets.SingleAsync(a=>a.Id==mediaId,ct);var clone=MediaAsset.Create(Guid.CreateVersion7(),a.OwnerId,a.Kind,a.Purpose,a.StorageKey,a.PosterKey,a.MimeType,a.Width,a.Height,a.Duration,a.Alt,change.At);db.MediaAssets.Add(clone);mediaId=clone.Id;}db.Posts.Add(post);db.PostAttachments.Add(new(post.Id,mediaId,0));}
      try{await db.SaveChangesAsync(ct);}catch(DbUpdateConcurrencyException){throw new RuleViolation("profile_changed");}
    }
    public Task<bool> FollowsAsync(Guid follower, Guid author, CancellationToken ct) =>
        db.Follows.AnyAsync(x => x.FollowerId == follower && x.FolloweeId == author, ct);

    internal IQueryable<PublicProfile> PublicProfiles(IQueryable<MemberProfile> profiles, Guid? viewer) => profiles.AsNoTracking().Select(p =>
        new PublicProfile(p.Id, p.Username, p.ShowRealName ? p.FirstName + " " + p.LastName : p.Username,
            p.Bio, p.Accent, db.Follows.Count(f => f.FolloweeId == p.Id), db.Follows.Count(f => f.FollowerId == p.Id),
            db.Posts.Count(x => x.AuthorId == p.Id && !x.Withdrawn && !x.ModerationHidden && x.Category == ContentCategory.General &&
                (x.Audience == PostAudience.Public || x.AuthorId == viewer || db.Follows.Any(f => f.FollowerId == viewer && f.FolloweeId == p.Id))),
            db.Follows.Any(f => f.FollowerId == viewer && f.FolloweeId == p.Id),p.AvatarId!=null?"/api/v1/media/"+p.AvatarId+(db.MediaAssets.Any(m=>m.Id==p.AvatarId&&m.Kind==MediaKind.Gif)?"?animated=1":""):null,p.CoverId!=null?"/api/v1/media/"+p.CoverId+(db.MediaAssets.Any(m=>m.Id==p.CoverId&&m.Kind==MediaKind.Gif)?"?animated=1":""):null,p.JoinedAt,new PublicProfileDetails(p.ShowGender?p.Gender:null,p.ShowPronouns?p.Pronouns:null,p.ShowLocation?p.Country:null,p.ShowLocation?p.City:null,p.ShowWebsite?p.Website:null,p.ShowInterests?p.Interests:Array.Empty<string>())));
    public Task<PublicProfile?> GetProfileAsync(string username, Guid? viewer, CancellationToken ct) =>
        PublicProfiles(visible.Profiles(viewer).Where(x => x.Username == username.ToLower()), viewer).SingleOrDefaultAsync(ct);
    public async Task<IReadOnlyList<PublicProfile>> SuggestionsAsync(Guid? viewer, CancellationToken ct) =>
        await PublicProfiles(visible.Profiles(viewer).Where(x => x.Id != viewer && !db.Follows.Any(f => f.FollowerId == viewer && f.FolloweeId == x.Id)).OrderBy(x => x.Username).Take(4), viewer).ToListAsync(ct);

    public async Task<Post> AddPostAsync(Post post, CancellationToken ct,IReadOnlyList<Guid>? mediaIds=null)
    {
        db.Posts.Add(post);
        db.PostTags.AddRange(BuzzUp.Domain.Discovery.ContentLabels.Hashtags(post.Body).Select(tag=>new BuzzUp.Domain.Discovery.PostTag(post.Id,tag)));
        if(mediaIds is not null)for(var i=0;i<mediaIds.Count;i++)db.PostAttachments.Add(new(post.Id,mediaIds[i],i));
        db.Outbox.Add(new() { Type = "PostPublished.v1", CreatedAt = post.CreatedAt,
            Payload = JsonSerializer.Serialize(new { post.Id, post.AuthorId }) });
        try { await db.SaveChangesAsync(ct); return post; }
        catch (DbUpdateException e) when (e.InnerException is PostgresException { SqlState: "23505" })
        {
            db.ChangeTracker.Clear();
            var prior = await FindRequestAsync(post.AuthorId, post.RequestId, ct);
            if (prior is not null && prior.Title == post.Title && prior.Body == post.Body && prior.Topic == post.Topic && prior.Audience == post.Audience && prior.Category == post.Category && prior.AllowDownloads==post.AllowDownloads && prior.IsReel==post.IsReel && prior.GifId==post.GifId && (await db.PostAttachments.Where(a=>a.PostId==prior.Id).OrderBy(a=>a.Position).Select(a=>a.MediaId).ToListAsync(ct)).SequenceEqual(mediaIds??[]))
                return prior;
            throw new RuleViolation("idempotency_conflict");
        }
    }

    internal IQueryable<Post> Eligible(Guid? viewer) => visible.Posts(viewer);
    public Task<bool> CanAccessPostAsync(Guid id, Guid? viewer, CancellationToken ct) => visible.Posts(viewer).AnyAsync(p => p.Id == id, ct);
    public Task<bool> CanSeeAccountAsync(Guid account, Guid? viewer, CancellationToken ct) => visible.CanSeeAccountAsync(account, viewer, ct);
    public Task<int> CountPostsSinceAsync(Guid author, DateTimeOffset since, CancellationToken ct) =>
        db.Posts.CountAsync(p => p.AuthorId == author && p.CreatedAt >= since && p.ProfileChange == "", ct);

    internal async Task<List<PostView>> ProjectAsync(IQueryable<Post> query, Guid? viewer, CancellationToken ct)
    {
        var comments = visible.Comments(viewer);
        return await (from post in query
               join p in db.Profiles on post.AuthorId equals p.Id
               select new PostView(post.Id, p.Id, p.Username,
                   p.ShowRealName ? p.FirstName + " " + p.LastName : p.Username, p.Accent,
                   post.Body, post.Topic, post.Audience.ToString(), post.CreatedAt,
                   db.Likes.Count(l => l.PostId == post.Id), comments.Count(r => r.PostId == post.Id),
                   db.Likes.Any(l => l.PostId == post.Id && l.AccountId == viewer),
                   db.Saves.Any(s => s.PostId == post.Id && s.AccountId == viewer),
                   db.Follows.Any(f => f.FollowerId == viewer && f.FolloweeId == p.Id), post.IsSample, post.Illustration,
                   (from link in db.PostAttachments join asset in db.MediaAssets on link.MediaId equals asset.Id where link.PostId==post.Id orderby link.Position select new MediaView(asset.Id,asset.Kind==MediaKind.Image?"image":asset.Kind==MediaKind.Gif?"gif":"video","/api/v1/media/"+asset.Id+(asset.Kind==MediaKind.Gif&&asset.MimeType=="image/webp"?"?animated=1":""),asset.PosterKey!=null?"/api/v1/media/"+asset.Id+"/poster":null,asset.Width,asset.Height,asset.Duration,asset.Alt)).ToList(),post.AllowDownloads,post.IsReel,db.Reposts.Count(r=>r.PostId==post.Id),db.Reposts.Any(r=>r.PostId==post.Id&&r.AccountId==viewer),p.AvatarId!=null?"/api/v1/media/"+p.AvatarId+(db.MediaAssets.Any(m=>m.Id==p.AvatarId&&m.Kind==MediaKind.Gif)?"?animated=1":""):null,post.ProfileChange,post.GifId,post.Revision,post.UpdatedAt,post.Title)).ToListAsync(ct);
    }

    public async Task<FeedPage> ReadFeedAsync(Guid? viewer, string kind, string? topic, string? query, string? cursor, CancellationToken ct)
    {
        var posts = Eligible(viewer);
        if(kind=="reels")posts=posts.Where(p=>p.IsReel);
        else if (kind == "following") posts = posts.Where(p => db.Follows.Any(f => f.FollowerId == viewer && f.FolloweeId == p.AuthorId));
        else if (kind == "saved") posts = posts.Where(p => db.Saves.Any(s => s.AccountId == viewer && s.PostId == p.Id));
        else if (kind != "discover") throw new RuleViolation("feed_invalid");
        if (!string.IsNullOrWhiteSpace(topic) && topic != "all") posts = posts.Where(p => p.Topic == topic);
        if (!string.IsNullOrWhiteSpace(query))
        {
            if (query.Length > 100) throw new RuleViolation("query_too_long");
            var term = query.Trim().ToLowerInvariant();
            posts = term.StartsWith("#") ? posts.Where(p=>db.PostTags.Any(t=>t.PostId==p.Id&&t.Tag==term.Substring(1))) : posts.Where(p => p.Title.ToLower().Contains(term) || p.Body.ToLower().Contains(term) || db.Profiles.Any(a => a.Id == p.AuthorId && a.Username.Contains(term.TrimStart('@'))));
        }
        if (!string.IsNullOrWhiteSpace(cursor))
        {
            var c = PageCursor.Read<Cursor>(cursor); PageCursor.Utc(c.At);
            if (c.Kind != kind || c.Topic != topic || c.Query != query) throw new RuleViolation("cursor_invalid");
            posts = posts.Where(p => p.CreatedAt < c.At || (p.CreatedAt == c.At && p.Id.CompareTo(c.Id) < 0));
        }
        var items = await ProjectAsync(posts.OrderByDescending(p => p.CreatedAt).ThenByDescending(p => p.Id).Take(21), viewer, ct);
        string? next = null;
        if (items.Count > 20)
        {
            items.RemoveAt(20); var last = items[^1];
            next = PageCursor.Write(new Cursor(last.CreatedAt, last.Id, kind, topic, query));
        }
        return new(items, next);
    }
    private sealed record Cursor(DateTimeOffset At, Guid Id, string Kind, string? Topic, string? Query);

    public async Task<PostView?> ReadPostAsync(Guid id, Guid? viewer, CancellationToken ct) =>
        (await ProjectAsync(Eligible(viewer).Where(p => p.Id == id), viewer, ct)).SingleOrDefault();
    public async Task<IReadOnlyList<ReplyView>> ReadRepliesAsync(Guid id, CancellationToken ct) =>
        await (from r in visible.Comments(null) join p in db.Profiles on r.AuthorId equals p.Id
               where r.PostId == id orderby r.CreatedAt, r.Id
               select new ReplyView(r.Id, p.Username, p.ShowRealName ? p.FirstName + " " + p.LastName : p.Username,
                   p.Accent, r.Body, r.CreatedAt)).Take(50).ToListAsync(ct);
    public async Task AddReplyAsync(Reply reply, CancellationToken ct) { db.Replies.Add(reply); await notifications.CommentAsync(reply,ct); await db.SaveChangesAsync(ct); }

    public Task SetFollowAsync(Follow follow, bool value, CancellationToken ct) => SetRelationAsync(
        db.Follows, x => x.FollowerId == follow.FollowerId && x.FolloweeId == follow.FolloweeId, follow, value, ct, () => notifications.StageAsync(BuzzUp.Domain.Notifications.NotificationKind.Follow,follow.FolloweeId,follow.FollowerId,follow.FolloweeId,null,null,clock.UtcNow,ct));
    public Task SetLikeAsync(Guid postId, Guid accountId, bool value, CancellationToken ct) => SetRelationAsync(
        db.Likes, x => x.PostId == postId && x.AccountId == accountId, new PostLike(postId, accountId), value, ct, () => notifications.PostAsync(BuzzUp.Domain.Notifications.NotificationKind.PostLike,postId,accountId,clock.UtcNow,ct));
    public Task SetSavedAsync(Guid postId, Guid accountId, bool value, CancellationToken ct) => SetRelationAsync(
        db.Saves, x => x.PostId == postId && x.AccountId == accountId, new SavedPost(postId, accountId), value, ct);
    private async Task SetRelationAsync<T>(DbSet<T> set, System.Linq.Expressions.Expression<Func<T, bool>> predicate, T entry, bool value, CancellationToken ct, Func<Task>? stage = null) where T : class
    {
        if (!value) { await set.Where(predicate).ExecuteDeleteAsync(ct); return; }
        if (await set.AnyAsync(predicate, ct)) return;
        set.Add(entry);
        if(stage is not null)await stage();
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException e) when (e.InnerException is PostgresException { SqlState: "23505" }) { db.ChangeTracker.Clear(); }
    }
}
