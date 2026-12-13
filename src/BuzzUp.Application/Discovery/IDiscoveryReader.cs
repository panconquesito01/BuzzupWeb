namespace BuzzUp.Application;
public sealed record TrendLabel { public string Name {get;init;}=""; public int Posts {get;init;} public int Authors {get;init;} }
public sealed record TrendGif { public string Id {get;init;}=""; public int Uses {get;init;} public int Authors {get;init;} }
public sealed record CategoryPage(IReadOnlyList<TrendLabel> Items, int? NextOffset);
public sealed record DiscoverySnapshot(IReadOnlyList<TrendLabel> Categories, IReadOnlyList<TrendLabel> Hashtags, IReadOnlyList<TrendGif> Gifs, DateTimeOffset From, DateTimeOffset Until);
public interface IDiscoveryReader
{
    Task<DiscoverySnapshot> TrendingAsync(CancellationToken ct);
    Task<CategoryPage> CategoriesAsync(string? query,int offset,CancellationToken ct);
    Task<IReadOnlyList<TrendLabel>> HashtagsAsync(string? query,CancellationToken ct);
    Task<IReadOnlyList<PublicProfile>> PeopleAsync(string query,Guid? viewer,CancellationToken ct);
    Task<CommentView> CommentAsync(Guid id,Guid postId,Guid? viewer,CancellationToken ct);
}
