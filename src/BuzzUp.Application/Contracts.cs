using BuzzUp.Domain.Profiles;
using BuzzUp.Domain.Publishing;
using BuzzUp.Domain.Relationships;

namespace BuzzUp.Application;

public sealed record PublicProfile(Guid Id, string Username, string DisplayName, string Bio, string Accent,
    int Followers, int Following, int Posts, bool IsFollowing, string? AvatarUrl = null, string? CoverUrl = null, DateTimeOffset? JoinedAt = null, PublicProfileDetails? Details=null);
public sealed record MyAccount(Guid Id, string Username, string FirstName, string LastName, DateOnly BirthDate,
    string Email, string Bio, bool ShowRealName, string? AvatarUrl = null, string? CoverUrl = null,bool NeedsAgreements=true, BuzzUp.Domain.Profiles.ProfileDetails? Details=null,int Revision=0,DateTimeOffset? UpdatedAt=null,DateTimeOffset? LastLoginAt=null,bool EmailVerified=false,string Status="active",string Role="member",bool EmailNotifications=true,bool InAppNotifications=true);
public sealed record PostView(Guid Id, Guid AuthorId, string Username, string DisplayName, string Accent,
    string Body, string Topic, string Audience, DateTimeOffset CreatedAt, int Likes, int Replies,
    bool IsLiked, bool IsSaved, bool IsFollowing, bool IsSample, string? Illustration, IReadOnlyList<MediaView>? Media = null, bool AllowDownloads = false, bool IsReel = false, int Reposts = 0, bool IsReposted = false, string? AvatarUrl = null,string ProfileChange="", string? GifId=null,int Revision=0,DateTimeOffset? UpdatedAt=null,string Title="");
public sealed record ReplyView(Guid Id, string Username, string DisplayName, string Accent, string Body, DateTimeOffset CreatedAt);
public sealed record FeedPage(IReadOnlyList<PostView> Items, string? NextCursor);
public sealed record CreatePostRequest(Guid RequestId, string Body, string Topic = "general",
    PostAudience Audience = PostAudience.Public, ContentCategory Category = ContentCategory.General, IReadOnlyList<Guid>? MediaIds = null, bool AllowDownloads = false, bool IsReel = false, string? GifId=null,string? Title=null);
public sealed record RegisterRequest(string Email, string Password, string Username, string FirstName,
    string LastName, DateOnly BirthDate, bool AcceptTerms, string Locale = "es",RegistrationAgreements? Agreements=null);
public sealed record LoginRequest(string Email, string Password, bool Remember = false, bool CancelDeletion = false);
public sealed record ConfirmEmailRequest(Guid AccountId, string Code, string? Password = null, bool ReplacePassword = false);
public sealed record AuthOutcome(bool Success, string? Code = null, Guid? AccountId = null);

public interface IClock { DateTimeOffset UtcNow { get; } }
public interface IAccounts
{
    Task<AuthOutcome> CreateAsync(MemberProfile profile, string email, string password, CancellationToken ct, string locale = "es",RegistrationAgreements? agreements=null);
    Task ResendConfirmationAsync(ResendConfirmationRequest request, CancellationToken ct);
    Task<AuthOutcome> ConfirmEmailAsync(ConfirmEmailRequest request, CancellationToken ct);
    Task<AuthOutcome> LoginAsync(LoginRequest request, CancellationToken ct);
    Task LogoutAsync();
    Task<MyAccount?> GetMeAsync(Guid accountId, CancellationToken ct);
}
public interface ISocialStore
{
    Task<MemberProfile?> FindProfileAsync(Guid id, CancellationToken ct);
    Task<PublicProfile?> GetProfileAsync(string username, Guid? viewer, CancellationToken ct);
    Task<IReadOnlyList<PublicProfile>> SuggestionsAsync(Guid? viewer, CancellationToken ct);
    Task SaveProfileAsync(CancellationToken ct,IReadOnlyList<ProfilePictureChange>? pictures=null);
    Task<Post?> FindPostAsync(Guid id, CancellationToken ct);
    Task<Post?> FindRequestAsync(Guid authorId, Guid requestId, CancellationToken ct);
    Task<Post> AddPostAsync(Post post, CancellationToken ct,IReadOnlyList<Guid>? mediaIds=null);
    Task SaveAsync(CancellationToken ct);
    Task<bool> CanAccessPostAsync(Guid id, Guid? viewer, CancellationToken ct);
    Task<bool> CanSeeAccountAsync(Guid account, Guid? viewer, CancellationToken ct);
    Task<int> CountPostsSinceAsync(Guid author, DateTimeOffset since, CancellationToken ct);
    Task<bool> FollowsAsync(Guid follower, Guid author, CancellationToken ct);
    Task SetFollowAsync(Follow follow, bool value, CancellationToken ct);
    Task<FeedPage> ReadFeedAsync(Guid? viewer, string kind, string? topic, string? query, string? cursor, CancellationToken ct);
    Task<PostView?> ReadPostAsync(Guid id, Guid? viewer, CancellationToken ct);
    Task<IReadOnlyList<ReplyView>> ReadRepliesAsync(Guid id, CancellationToken ct);
    Task AddReplyAsync(Reply reply, CancellationToken ct);
    Task SetLikeAsync(Guid postId, Guid accountId, bool value, CancellationToken ct);
    Task SetSavedAsync(Guid postId, Guid accountId, bool value, CancellationToken ct);
}
