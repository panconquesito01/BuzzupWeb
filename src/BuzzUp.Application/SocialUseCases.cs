using BuzzUp.Domain.Common;
using BuzzUp.Domain.Media;
using BuzzUp.Domain.Publishing;
using BuzzUp.Domain.Relationships;

namespace BuzzUp.Application;

public sealed class PostUseCases(ISocialStore store, IClock clock,IMediaAssetStore media)
{
    public async Task<PostView> PublishAsync(Guid actor, CreatePostRequest request, CancellationToken ct)
    {
        var ids=request.MediaIds??[];
        if(ids.Count>4||ids.Distinct().Count()!=ids.Count)throw new RuleViolation("media_invalid");
        var attachments=new List<MediaAsset>();foreach(var id in ids){var a=await media.FindAsync(id,ct);if(a is null||a.OwnerId!=actor||a.Purpose!=MediaPurpose.Post)throw new RuleViolation("media_unavailable");attachments.Add(a);}
        if(attachments.Any(a=>a.Kind==MediaKind.Video)&&attachments.Count!=1)throw new RuleViolation("media_invalid");
        if(request.IsReel&&(attachments.Count!=1||attachments[0].Kind!=MediaKind.Video||attachments[0].Duration>90))throw new RuleViolation("reel_invalid");
        var prior = await store.FindRequestAsync(actor, request.RequestId, ct);
        if (prior is not null)
        {
            if (prior.Body != request.Body.Trim() || prior.Topic != request.Topic || prior.Audience != request.Audience || prior.Category != request.Category || prior.AllowDownloads!=request.AllowDownloads || prior.IsReel!=request.IsReel)
                throw new RuleViolation("idempotency_conflict");
            var priorView=await store.ReadPostAsync(prior.Id,actor,ct)??throw new RuleViolation("post_unavailable");
            if(!(priorView.Media??[]).Select(m=>m.Id).SequenceEqual(ids))throw new RuleViolation("idempotency_conflict");return priorView;
        }
        var post = Post.Create(actor, request.RequestId, request.Body, request.Topic, request.Audience, request.Category, clock.UtcNow,ids.Count>0);
        post.ConfigureMedia(request.AllowDownloads,request.IsReel);
        post = await store.AddPostAsync(post, ct,ids);
        return await store.ReadPostAsync(post.Id, actor, ct) ?? throw new RuleViolation("post_unavailable");
    }

    public async Task RequireAccessAsync(Guid id, Guid? actor, CancellationToken ct)
    {
        var post = await store.FindPostAsync(id, ct);
        if (post is null || post.Withdrawn || post.Category != ContentCategory.General ||
            (post.Audience == PostAudience.Followers && actor != post.AuthorId &&
                (actor is null || !await store.FollowsAsync(actor.Value, post.AuthorId, ct))))
            throw new RuleViolation("post_unavailable");
    }

    public async Task ReplyAsync(Guid id, Guid actor, string body, CancellationToken ct)
    {
        await RequireAccessAsync(id, actor, ct);
        await store.AddReplyAsync(Reply.Create(id, actor, body, clock.UtcNow), ct);
    }
    public async Task LikeAsync(Guid id, Guid actor, bool value, CancellationToken ct)
    { await RequireAccessAsync(id, actor, ct); await store.SetLikeAsync(id, actor, value, ct); }
    public async Task SaveAsync(Guid id, Guid actor, bool value, CancellationToken ct)
    { await RequireAccessAsync(id, actor, ct); await store.SetSavedAsync(id, actor, value, ct); }
    public async Task WithdrawAsync(Guid id, Guid actor, CancellationToken ct)
    {
        var post = await store.FindPostAsync(id, ct) ?? throw new RuleViolation("post_unavailable");
        post.Withdraw(actor); await store.SaveAsync(ct);
    }
}

public sealed class ProfileUseCases(ISocialStore store, IClock clock,IMediaAssetStore media)
{
    public async Task UpdateAsync(Guid actor, string bio, bool showRealName, string? firstName, string? lastName, DateOnly? birthDate, CancellationToken ct,Guid? avatar=null,Guid? cover=null,bool replacePictures=false)
    {
        var profile = await store.FindProfileAsync(actor, ct) ?? throw new RuleViolation("profile_unavailable");
        if(replacePictures){foreach(var pair in new[]{(avatar,MediaPurpose.Avatar),(cover,MediaPurpose.Cover)})if(pair.Item1 is Guid id){var a=await media.FindAsync(id,ct);if(a is null||a.OwnerId!=actor||a.Purpose!=pair.Item2)throw new RuleViolation("media_unavailable");}profile.SetPictures(avatar,cover);}
        profile.UpdateIdentity(firstName ?? profile.FirstName, lastName ?? profile.LastName, birthDate ?? profile.BirthDate, clock.UtcNow);
        profile.Update(bio, showRealName); await store.SaveProfileAsync(ct);
    }
    public async Task PrivacyAsync(Guid actor,bool showName,CancellationToken ct){var profile=await store.FindProfileAsync(actor,ct)??throw new RuleViolation("profile_unavailable");profile.Update(profile.Bio,showName);await store.SaveProfileAsync(ct);}
    public async Task FollowAsync(Guid actor, Guid target, bool value, CancellationToken ct)
    {
        if (await store.FindProfileAsync(target, ct) is null) throw new RuleViolation("profile_unavailable");
        await store.SetFollowAsync(Follow.Create(actor, target), value, ct);
    }
}
