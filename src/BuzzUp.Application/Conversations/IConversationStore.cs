using BuzzUp.Domain.Publishing;
namespace BuzzUp.Application;
public sealed record CommentView(Guid Id,Guid AuthorId,string Username,string DisplayName,string? AvatarUrl,string Body,DateTimeOffset CreatedAt,DateTimeOffset? EditedAt,Guid? ParentId,int Depth,int Revision,bool Removed,int Likes,bool IsLiked,IReadOnlyList<MediaView>? Media=null,bool AllowDownloads=false,string? GifId=null);
public sealed record CommentPage(IReadOnlyList<CommentView> Items,string? NextCursor);
public sealed record CreateComment(Guid RequestId,string Body,Guid? ParentId=null,IReadOnlyList<Guid>? MediaIds=null,bool AllowDownloads=false,string? GifId=null);
public interface IConversationStore
{
 Task<Reply?> FindAsync(Guid id,CancellationToken ct);
 Task<Reply?> FindRequestAsync(Guid actor,Guid requestId,CancellationToken ct);
 Task AddAsync(Reply comment,IReadOnlyList<Guid> mediaIds,CancellationToken ct);
 Task<IReadOnlyList<Guid>> MediaIdsAsync(Guid commentId,CancellationToken ct);
 Task SaveAsync(CancellationToken ct);
 Task<CommentPage> ReadAsync(Guid postId,Guid? viewer,string? cursor,CancellationToken ct);
 Task SetLikeAsync(Guid id,Guid actor,bool value,CancellationToken ct);
 Task SetRepostAsync(Guid postId,Guid actor,bool value,DateTimeOffset now,CancellationToken ct);
}
