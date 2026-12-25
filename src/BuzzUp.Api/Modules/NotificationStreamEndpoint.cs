using System.Data.Common;
using System.Security.Claims;
using BuzzUp.Application;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;
namespace BuzzUp.Api;
internal static class NotificationStreamEndpoint
{
    public static void MapNotificationStream(this WebApplication app) =>
        app.MapGet("/api/v1/me/notifications/events",StreamAsync).RequireAuthorization().RequireRateLimiting("notification-streams");
    private static async Task StreamAsync(HttpContext context,INotificationEvents events,INotificationStreamSession session,IOptions<IdentityOptions> identity,IConfiguration config)
    {
        var origin=context.Request.Headers.Origin.ToString();
        var expected=config["Security:WebOrigin"]??config["Web:Origin"]??"http://localhost:3000";
        if(origin.Length>0&&!string.Equals(origin,new Uri(expected).GetLeftPart(UriPartial.Authority),StringComparison.OrdinalIgnoreCase)){context.Response.StatusCode=403;return;}
        var actor=Guid.Parse(context.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var stamp=context.User.FindFirstValue(identity.Value.ClaimsIdentity.SecurityStampClaimType);
        var auth=await context.AuthenticateAsync(IdentityConstants.ApplicationScheme);
        var sessionId=BuzzUp.Infrastructure.Identity.AccountSessions.IdOf(auth.Properties);
        if(!await session.IsValidAsync(actor,stamp,sessionId,context.RequestAborted)){context.Response.StatusCode=401;return;}
        context.Features.Get<IHttpResponseBodyFeature>()?.DisableBuffering();
        context.Response.ContentType="text/event-stream; charset=utf-8";
        context.Response.Headers.CacheControl="no-cache, no-store, no-transform";
        context.Response.Headers["X-Accel-Buffering"]="no";
        using var lifetime=CancellationTokenSource.CreateLinkedTokenSource(context.RequestAborted);
        lifetime.CancelAfter(TimeSpan.FromMinutes(10));var ct=lifetime.Token;
        await using var reader=events.Subscribe(actor,ct).GetAsyncEnumerator(ct);
        Task<bool>? pending=null;
        try {
            await context.Response.WriteAsync("retry: 2000\n\n",ct);await context.Response.Body.FlushAsync(ct);
            pending=reader.MoveNextAsync().AsTask();var heartbeat=Task.Delay(TimeSpan.FromSeconds(10),ct);
            while(!ct.IsCancellationRequested) {
                var next=await Task.WhenAny(pending,heartbeat);string? kind=null;
                if(next==pending){if(!await pending)break;var signal=reader.Current;kind=signal==NotificationSignal.Ready?"ready":signal==NotificationSignal.Changed?"changed":"reconnecting";pending=reader.MoveNextAsync().AsTask();}
                else heartbeat=Task.Delay(TimeSpan.FromSeconds(10),ct);
                bool valid;
                try{valid=!(auth.Properties?.ExpiresUtc is DateTimeOffset expires&&expires<=DateTimeOffset.UtcNow)&&await session.IsValidAsync(actor,stamp,sessionId,ct);}
                catch(DbException){await Send(context,"reconnecting",ct);continue;}
                if(!valid){await Send(context,"session-ended",ct);break;}
                if(kind is not null)await Send(context,kind,ct);
                else {await context.Response.WriteAsync(": keep-alive\n\n",ct);await context.Response.Body.FlushAsync(ct);}
            }
        }
        catch(OperationCanceledException)when(ct.IsCancellationRequested){}
        catch(IOException){}
        finally {lifetime.Cancel();if(pending is not null)try{await pending;}catch(OperationCanceledException){} }
    }
    private static async Task Send(HttpContext context,string kind,CancellationToken ct){await context.Response.WriteAsync($"event: {kind}\ndata: {{}}\n\n",ct);await context.Response.Body.FlushAsync(ct);}
}
