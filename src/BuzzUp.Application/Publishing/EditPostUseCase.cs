using BuzzUp.Domain.Common;
using BuzzUp.Domain.Media;
using BuzzUp.Domain.Publishing;

namespace BuzzUp.Application;

public sealed class EditPostUseCase(ISocialStore social, IPostEditor editor, IMediaAssetStore media, IGifCatalog gifs, IClock clock)
{
    public async Task<PostView> ExecuteAsync(Guid id, Guid actor, EditPostRequest request, CancellationToken ct)
    {
        var post = await social.FindPostAsync(id, ct) ?? throw new RuleViolation("post_unavailable");
        if (post.AuthorId != actor) throw new RuleViolation("not_owner");
        if (post.Unavailable) throw new RuleViolation("post_unavailable");
        if (post.LastEditRequestId == request.RequestId) return await ReplayAsync(post, actor, request, ct);
        if (post.Revision != request.Revision) throw new RuleViolation("post_changed");
        var ids = request.MediaIds ?? [];
        if (ids.Count > 4 || ids.Distinct().Count() != ids.Count) throw new RuleViolation("media_invalid");
        if (request.GifId is not null && (ids.Count > 0 || request.IsReel)) throw new RuleViolation("gif_selection_conflict");
        var existing = await editor.MediaIdsAsync(id, ct);
        var assets = new List<MediaAsset>();
        foreach (var mediaId in ids)
        {
            var asset = await media.FindAsync(mediaId, ct);
            if (asset is null || asset.OwnerId != actor || (asset.Purpose != MediaPurpose.Post && !existing.Contains(mediaId)))
                throw new RuleViolation("media_unavailable");
            assets.Add(asset);
        }
        if (assets.Any(a => a.Kind != MediaKind.Image) && assets.Count != 1) throw new RuleViolation("media_invalid");
        if (request.IsReel && (assets.Count != 1 || assets[0].Kind != MediaKind.Video || assets[0].Duration > 90))
            throw new RuleViolation("reel_invalid");
        var descriptions = request.MediaDescriptions ?? [];
        if (descriptions.Count > 4 || descriptions.Select(d => d.Id).Distinct().Count() != descriptions.Count ||
            descriptions.Any(d => !ids.Contains(d.Id) || d.Alt is null || d.Alt.Length > 500)) throw new RuleViolation("media_invalid");
        // Keep an existing validated GIF editable even if the provider is temporarily unavailable.
        if (request.GifId is not null && request.GifId != post.GifId) await gifs.ValidateAsync(request.GifId, ct);
        post.Edit(actor, request.RequestId, request.Revision, request.Body ?? "", request.Topic, request.Audience,
            ids.Count > 0, request.GifId, request.AllowDownloads, request.IsReel, clock.UtcNow, request.Title);
        try { await editor.SaveAsync(post, ids, descriptions, ct); }
        catch (RuleViolation e) when (e.Code is "post_changed" or "media_unavailable")
        {
            var latest = await social.FindPostAsync(id, ct);
            if (latest is null || latest.Unavailable) throw new RuleViolation("post_unavailable");
            if (latest.LastEditRequestId != request.RequestId) { if (latest.Revision != request.Revision) throw new RuleViolation("post_changed"); throw; }
            return await ReplayAsync(latest, actor, request, ct);
        }
        return await social.ReadPostAsync(id, actor, ct) ?? throw new RuleViolation("post_unavailable");
    }

    private async Task<PostView> ReplayAsync(Post post, Guid actor, EditPostRequest request, CancellationToken ct)
    {
        if (post.Revision != (long)request.Revision + 1) throw new RuleViolation("post_changed");
        var ids = request.MediaIds ?? [];
        if (post.Title != (request.Title ?? "").Trim() || post.Body != (request.Body ?? "").Trim() || post.Topic != BuzzUp.Domain.Discovery.ContentLabels.Topic(request.Topic) ||
            post.Audience != request.Audience || post.GifId != request.GifId || post.IsReel != request.IsReel ||
            post.AllowDownloads != (ids.Count > 0 && request.AllowDownloads) ||
            !(await editor.MediaIdsAsync(post.Id, ct)).SequenceEqual(ids)) throw new RuleViolation("idempotency_conflict");
        foreach (var description in request.MediaDescriptions ?? [])
            if (!ids.Contains(description.Id) || (await media.FindAsync(description.Id, ct))?.Alt != description.Alt?.Trim())
                throw new RuleViolation("idempotency_conflict");
        return await social.ReadPostAsync(post.Id, actor, ct) ?? throw new RuleViolation("post_unavailable");
    }
}
