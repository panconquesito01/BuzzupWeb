using BuzzUp.Application;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
namespace BuzzUp.Infrastructure.Discovery;

/// <summary>Shares the public rankings between visitors. Personalised results are never cached.</summary>
public sealed class CachedDiscoveryReader(DiscoveryReader inner, IMemoryCache cache, IConfiguration config) : IDiscoveryReader
{
    private static readonly SemaphoreSlim Gate = new(1);
    private readonly TimeSpan duration = TimeSpan.FromSeconds(config.GetValue("Discovery:CacheSeconds", 30));
    private async Task<T> SharedAsync<T>(string key, Func<Task<T>> load, CancellationToken ct)
    {
        if (duration <= TimeSpan.Zero) return await load();
        if (cache.TryGetValue(key, out T? value)) return value!;
        await Gate.WaitAsync(ct); // Only one request recalculates; the others wait for its result.
        try
        {
            if (cache.TryGetValue(key, out value)) return value!;
            return cache.Set(key, await load(), duration);
        }
        finally { Gate.Release(); }
    }
    public Task<DiscoverySnapshot> TrendingAsync(CancellationToken ct) => SharedAsync("discovery:trending", () => inner.TrendingAsync(ct), ct);
    public Task<CategoryPage> CategoriesAsync(string? query, int offset, CancellationToken ct) =>
        string.IsNullOrWhiteSpace(query) && offset == 0 ? SharedAsync("discovery:categories", () => inner.CategoriesAsync(null, 0, ct), ct) : inner.CategoriesAsync(query, offset, ct);
    public Task<IReadOnlyList<TrendLabel>> HashtagsAsync(string? query, CancellationToken ct) =>
        string.IsNullOrWhiteSpace(query) ? SharedAsync("discovery:hashtags", () => inner.HashtagsAsync(null, ct), ct) : inner.HashtagsAsync(query, ct);
    public Task<IReadOnlyList<PublicProfile>> PeopleAsync(string query, Guid? viewer, CancellationToken ct) => inner.PeopleAsync(query, viewer, ct);
    public Task<CommentView> CommentAsync(Guid id, Guid postId, Guid? viewer, CancellationToken ct) => inner.CommentAsync(id, postId, viewer, ct);
}
