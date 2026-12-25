using System.Security.Claims;
using BuzzUp.Api.Hosting;
using BuzzUp.Application;
namespace BuzzUp.Api;

internal static class SafetyEndpoints
{
    private static Guid Actor(ClaimsPrincipal user) => Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);
    private sealed record Toggle(bool Value);

    public static void MapSafety(this WebApplication app)
    {
        var api = app.MapGroup("/api/v1").RequireAuthorization().RequireRateLimiting(RateLimits.General);
        api.MapPost("/reports", async (CreateReport request, ClaimsPrincipal user, ISafety safety, CancellationToken ct) =>
        { await safety.ReportAsync(Actor(user), request, ct); return Results.NoContent(); }).RequireRateLimiting(RateLimits.Report);
        api.MapGet("/me/blocks", async (ClaimsPrincipal user, ISafety safety, CancellationToken ct) => Results.Ok(await safety.BlockedAsync(Actor(user), ct)));
        api.MapPut("/relationships/{id:guid}/block", async (Guid id, Toggle request, ClaimsPrincipal user, ISafety safety, CancellationToken ct) =>
        { await safety.SetBlockAsync(Actor(user), id, request.Value, ct); return Results.NoContent(); });

        var moderation = api.MapGroup("/moderation").AddEndpointFilter<ModeratorFilter>();
        moderation.MapGet("/reports", async (string? cursor, IModeration store, CancellationToken ct) => Results.Ok(await store.ReportsAsync(cursor, ct)));
        moderation.MapGet("/log", async (IModeration store, CancellationToken ct) => Results.Ok(await store.LogAsync(ct)));
        moderation.MapGet("/switches", async (IModeration store, CancellationToken ct) => Results.Ok(await store.SwitchesAsync(ct)));
        moderation.MapPost("/actions", async (ModerationCommand command, ClaimsPrincipal user, IModeration store, CancellationToken ct) =>
        { await store.ExecuteAsync(Actor(user), command, ct); return Results.NoContent(); });
        moderation.MapPut("/switches/{name}", async (string name, Toggle request, ClaimsPrincipal user, IModeration store, CancellationToken ct) =>
        { await store.SetSwitchAsync(Actor(user), name, request.Value, ct); return Results.NoContent(); });
    }
}
internal sealed class ModeratorFilter(IModeration moderation) : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var actor = Guid.Parse(context.HttpContext.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        return await moderation.DenialAsync(actor, context.HttpContext.RequestAborted) is { } code
            ? Results.Problem(statusCode: 403, extensions: new Dictionary<string, object?> { ["code"] = code }) : await next(context);
    }
}
/// <summary>Stops an area while a moderator keeps it paused.</summary>
internal static class SiteSwitchFilter
{
    public static RouteHandlerBuilder PausedBy(this RouteHandlerBuilder route, string area) => route.AddEndpointFilter(async (context, next) =>
    { await context.HttpContext.RequestServices.GetRequiredService<ISafety>().RequireOpenAsync(area, context.HttpContext.RequestAborted); return await next(context); });
}
