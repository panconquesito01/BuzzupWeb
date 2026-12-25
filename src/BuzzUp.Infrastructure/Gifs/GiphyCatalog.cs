using System.Net;
using System.Text.Json;
using BuzzUp.Application;
using BuzzUp.Domain.Common;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;

namespace BuzzUp.Infrastructure.Gifs;

// Searches and playback go directly from the browser to GIPHY. This independent
// metadata check authorizes publication; no provider media/URLs are stored.
public sealed class GiphyCatalog(HttpClient http, IConfiguration config, Microsoft.Extensions.Caching.Memory.IMemoryCache? cache = null) : IGifCatalog
{
    public GifCatalogConfiguration Configuration => new(!string.IsNullOrWhiteSpace(Key), "giphy", string.IsNullOrWhiteSpace(Key) ? null : Key, "pg");
    private string? Key => config["Gifs:Giphy:WebApiKey"];
    public async Task ValidateAsync(string id, CancellationToken ct)
    {
        if (!ValidId(id)) throw new RuleViolation("gif_invalid");
        if (!Configuration.Enabled) throw new RuleViolation("gif_not_configured");
        // Popular GIFs are reused often; asking once an hour protects the shared quota.
        if (cache?.Get("gif:" + id) is true) return;
        using var timeout=CancellationTokenSource.CreateLinkedTokenSource(ct);timeout.CancelAfter(TimeSpan.FromSeconds(8));var token=timeout.Token;
        try
        {
            using var response = await http.GetAsync($"https://api.giphy.com/v1/gifs/{Uri.EscapeDataString(id)}?api_key={Uri.EscapeDataString(Key!)}&rating=pg", HttpCompletionOption.ResponseHeadersRead, token);
            if (response.StatusCode == HttpStatusCode.TooManyRequests) throw new RuleViolation("gif_rate_limited");
            if (response.StatusCode is HttpStatusCode.NotFound or HttpStatusCode.BadRequest) throw new RuleViolation("gif_unavailable");
            if (!response.IsSuccessStatusCode) throw new RuleViolation("gif_service_unavailable");
            if (response.Content.Headers.ContentLength > 262144) throw new RuleViolation("gif_service_unavailable");
            await using var input = await response.Content.ReadAsStreamAsync(token);
            using var buffer = new MemoryStream(); var bytes = new byte[8192]; int read;
            while ((read = await input.ReadAsync(bytes, token)) > 0) { if (buffer.Length + read > 262144) throw new RuleViolation("gif_service_unavailable"); buffer.Write(bytes, 0, read); }
            using var json = JsonDocument.Parse(buffer.ToArray());
            if (!json.RootElement.TryGetProperty("data", out var data) || data.ValueKind != JsonValueKind.Object ||
                !data.TryGetProperty("id", out var returned) || returned.GetString() != id ||
                !data.TryGetProperty("type", out var type) || type.GetString() != "gif" ||
                !data.TryGetProperty("rating", out var rating) || rating.GetString() is not ("g" or "pg")) throw new RuleViolation("gif_unavailable");
            cache?.Set("gif:" + id, true, TimeSpan.FromHours(1));
        }
        catch (HttpRequestException) { throw new RuleViolation("gif_service_unavailable"); }
        catch (OperationCanceledException) when (!ct.IsCancellationRequested) { throw new RuleViolation("gif_service_unavailable"); }
        catch (IOException) { throw new RuleViolation("gif_service_unavailable"); }
        catch (InvalidOperationException) { throw new RuleViolation("gif_service_unavailable"); }
        catch (JsonException) { throw new RuleViolation("gif_service_unavailable"); }
    }
    public static bool ValidId(string? id) => id is { Length: > 0 and <= 100 } && id.All(char.IsAsciiLetterOrDigit);
}
