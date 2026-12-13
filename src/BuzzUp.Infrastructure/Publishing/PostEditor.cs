using System.Text.Json;
using BuzzUp.Application;
using BuzzUp.Domain.Common;
using BuzzUp.Domain.Discovery;
using BuzzUp.Domain.Media;
using BuzzUp.Domain.Publishing;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;
namespace BuzzUp.Infrastructure.Publishing;

public sealed class PostEditor(BuzzUpDbContext db) : IPostEditor
{
    public async Task<IReadOnlyList<Guid>> MediaIdsAsync(Guid id, CancellationToken ct) =>
        await db.PostAttachments.AsNoTracking().Where(a => a.PostId == id).OrderBy(a => a.Position).Select(a => a.MediaId).ToListAsync(ct);

    public async Task SaveAsync(Post post, IReadOnlyList<Guid> ids, IReadOnlyList<PostMediaDescription> descriptions, CancellationToken ct)
    {
        var links = await db.PostAttachments.Where(a => a.PostId == post.Id).ToListAsync(ct);
        db.PostAttachments.RemoveRange(links.Where(a => !ids.Contains(a.MediaId)));
        for (var i = 0; i < ids.Count; i++)
        {
            var link = links.SingleOrDefault(a => a.MediaId == ids[i]);
            if (link is null) db.PostAttachments.Add(new(post.Id, ids[i], i));
            else db.Entry(link).Property(a => a.Position).CurrentValue = i;
        }
        var tags = ContentLabels.Hashtags(post.Body);
        var oldTags = await db.PostTags.Where(t => t.PostId == post.Id).ToListAsync(ct);
        db.PostTags.RemoveRange(oldTags.Where(t => !tags.Contains(t.Tag)));
        db.PostTags.AddRange(tags.Where(t => !oldTags.Any(old => old.Tag == t)).Select(t => new PostTag(post.Id, t)));
        var assets = await db.MediaAssets.Where(a => ids.Contains(a.Id)).ToListAsync(ct);
        foreach (var description in descriptions) assets.Single(a => a.Id == description.Id).Describe(post.AuthorId, description.Alt);
        db.Outbox.Add(new() { Type = "PostEdited.v1", SubjectId = post.Id, CreatedAt = post.UpdatedAt!.Value,
            Payload = JsonSerializer.Serialize(new { post.Id, post.AuthorId, post.Revision }) });
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateConcurrencyException) { db.ChangeTracker.Clear(); throw new RuleViolation("post_changed"); }
        catch (DbUpdateException e) when (e.InnerException is PostgresException { SqlState: "23505" })
        { db.ChangeTracker.Clear(); throw new RuleViolation("media_unavailable"); }
    }
}
