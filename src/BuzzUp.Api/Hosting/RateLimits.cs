using System.Security.Claims;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
namespace BuzzUp.Api.Hosting;

/// <summary>Per-action limits, counted per account or, for visitors, per address.</summary>
internal static class RateLimits
{
    public const string General = "general", Media = "media", Search = "search", Auth = "auth", Register = "register", Publish = "publish", Comment = "comment",
        Follow = "follow", React = "react", Report = "report", Uploads = "uploads", AccountSecurity = "account-security", Activity = "activity", Streams = "notification-streams";
    // Applied to a shared address so that one visitor cannot use up everyone's allowance as easily.
    private const int SharedAddressFactor = 20;

    public static void AddBuzzUpRateLimits(this IServiceCollection services, IConfiguration config)
    {
        var factor = Math.Max(1, config.GetValue("RateLimits:Factor", 1));
        var minute = TimeSpan.FromMinutes(1); var hour = TimeSpan.FromHours(1);
        services.AddRateLimiter(o =>
        {
            void Window(string name, int permits, TimeSpan window) => o.AddPolicy(name, c => Fixed(c, name, permits * factor, window));
            o.AddPolicy(General, c => HttpMethods.IsGet(c.Request.Method) ? Fixed(c, "read", 300 * factor, minute) : Fixed(c, "write", 60 * factor, minute));
            // The feed doubles as search; only its text queries are expensive.
            o.AddPolicy(Search, c => c.Request.Path.Value!.EndsWith("/feed", StringComparison.Ordinal) && string.IsNullOrEmpty(c.Request.Query["query"])
                ? Fixed(c, "read", 300 * factor, minute) : Fixed(c, "search", 60 * factor, minute));
            Window(Media, 1200, minute); Window(Auth, 20, minute); Window(Register, 5, hour);
            Window(Publish, 10, minute); Window(Comment, 30, minute); Window(Follow, 60, hour); Window(React, 60, minute); Window(Report, 20, hour);
            Window(Uploads, 12, minute); Window(AccountSecurity, 60, minute); Window(Activity, 240, minute);
            o.AddPolicy(Streams, c => RateLimitPartition.GetConcurrencyLimiter("stream|" + Caller(c), _ => new ConcurrencyLimiterOptions { PermitLimit = 16, QueueLimit = 0 }));
            o.OnRejected = async (rejected, ct) =>
            {
                var response = rejected.HttpContext.Response; response.StatusCode = 429;
                if (rejected.Lease.TryGetMetadata(MetadataName.RetryAfter, out var wait)) response.Headers.RetryAfter = ((int)Math.Ceiling(wait.TotalSeconds)).ToString();
                await Results.Problem(statusCode: 429, extensions: new Dictionary<string, object?> { ["code"] = "rate_limited" }).ExecuteAsync(rejected.HttpContext);
            };
        });
    }
    private static string? Account(HttpContext c) => c.User.FindFirstValue(ClaimTypes.NameIdentifier);
    private static string Caller(HttpContext c) => Account(c) ?? ClientAddress.Key(c);
    private static RateLimitPartition<string> Fixed(HttpContext c, string name, int permits, TimeSpan window)
    {
        if (Account(c) is null && !ClientAddress.Identifies(c)) permits *= SharedAddressFactor;
        return RateLimitPartition.GetFixedWindowLimiter(name + "|" + Caller(c), _ => new FixedWindowRateLimiterOptions { PermitLimit = permits, Window = window, QueueLimit = 0 });
    }
}
