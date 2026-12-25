using BuzzUp.Application;
namespace BuzzUp.Api;
internal static class GifEndpoints
{
    public static void MapGifs(this WebApplication app) => app.MapGet("/api/v1/gifs/config", (IGifCatalog gifs) => Results.Ok(gifs.Configuration)).RequireRateLimiting(BuzzUp.Api.Hosting.RateLimits.General);
}
