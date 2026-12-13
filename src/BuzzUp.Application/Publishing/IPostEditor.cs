using BuzzUp.Domain.Publishing;
namespace BuzzUp.Application;

public sealed record PostMediaDescription(Guid Id, string Alt);
public sealed record EditPostRequest(Guid RequestId, int Revision, string Body, string Topic,
    PostAudience Audience, IReadOnlyList<Guid>? MediaIds = null, bool AllowDownloads = false,
    bool IsReel = false, string? GifId = null, IReadOnlyList<PostMediaDescription>? MediaDescriptions = null, string? Title = null);

public interface IPostEditor
{
    Task<IReadOnlyList<Guid>> MediaIdsAsync(Guid id, CancellationToken ct);
    Task SaveAsync(Post post, IReadOnlyList<Guid> ids, IReadOnlyList<PostMediaDescription> descriptions, CancellationToken ct);
}
