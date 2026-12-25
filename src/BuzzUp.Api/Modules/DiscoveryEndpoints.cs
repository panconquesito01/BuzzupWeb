using System.Security.Claims;
using BuzzUp.Api.Hosting;
using BuzzUp.Application;
namespace BuzzUp.Api;
internal static class DiscoveryEndpoints
{
    public static void MapDiscovery(this WebApplication app)
    {
        var api=app.MapGroup("/api/v1/discovery").RequireRateLimiting(RateLimits.Search);
        api.MapGet("/trending",async(IDiscoveryReader reader,CancellationToken ct)=>Results.Ok(await reader.TrendingAsync(ct))).RequireRateLimiting(RateLimits.General);
        api.MapGet("/categories",async(string? query,int? offset,IDiscoveryReader reader,CancellationToken ct)=>Results.Ok(await reader.CategoriesAsync(query,offset??0,ct)));
        api.MapGet("/hashtags",async(string? query,IDiscoveryReader reader,CancellationToken ct)=>Results.Ok(await reader.HashtagsAsync(query,ct)));
        api.MapGet("/people",async(string query,ClaimsPrincipal u,IDiscoveryReader reader,CancellationToken ct)=>Results.Ok(await reader.PeopleAsync(query,Guid.TryParse(u.FindFirstValue(ClaimTypes.NameIdentifier),out var id)?id:null,ct)));
        app.MapGet("/api/v1/comments/{id:guid}",async(Guid id,Guid postId,ClaimsPrincipal u,IDiscoveryReader reader,CancellationToken ct)=>Results.Ok(await reader.CommentAsync(id,postId,Guid.TryParse(u.FindFirstValue(ClaimTypes.NameIdentifier),out var actor)?actor:null,ct))).RequireRateLimiting(RateLimits.General);
    }
}
