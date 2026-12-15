using System.Security.Claims;
using BuzzUp.Application;
namespace BuzzUp.Api;
internal static class NotificationEndpoints
{
    private static Guid Actor(ClaimsPrincipal user)=>Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);
    public static void MapNotifications(this WebApplication app)
    {
        var api=app.MapGroup("/api/v1/me/notifications").RequireAuthorization().RequireRateLimiting("activity");
        api.MapGet("",async(ClaimsPrincipal user,bool? unreadOnly,string? cursor,INotificationStore store,CancellationToken ct)=>Results.Ok(await store.ReadAsync(Actor(user),unreadOnly??false,cursor,ct)));
        api.MapPut("/{id:guid}/read",async(Guid id,ClaimsPrincipal user,INotificationStore store,CancellationToken ct)=>{await store.MarkReadAsync(Actor(user),id,ct);return Results.NoContent();});
        api.MapPut("/read-all",async(ClaimsPrincipal user,INotificationStore store,CancellationToken ct)=>{await store.MarkAllReadAsync(Actor(user),ct);return Results.NoContent();});
        api.MapPut("/preferences",async(NotificationPreference request,ClaimsPrincipal user,INotificationStore store,CancellationToken ct)=>{await store.SetEnabledAsync(Actor(user),request.Value,ct);return Results.NoContent();});
    }
    private sealed record NotificationPreference(bool Value);
}
