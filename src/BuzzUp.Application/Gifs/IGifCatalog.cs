namespace BuzzUp.Application;

// This is a browser API key, intentionally used by GIPHY's direct client integration.
public sealed record GifCatalogConfiguration(bool Enabled, string Provider, string? WebApiKey, string Rating);
public interface IGifCatalog
{
    GifCatalogConfiguration Configuration { get; }
    Task ValidateAsync(string id, CancellationToken ct);
}
