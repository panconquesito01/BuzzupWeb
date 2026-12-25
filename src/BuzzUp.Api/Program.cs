using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using BuzzUp.Api;
using BuzzUp.Api.Hosting;
using BuzzUp.Domain.Common;
using BuzzUp.Infrastructure;
using BuzzUp.Infrastructure.Persistence;
using BuzzUp.Infrastructure.Email;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.ConfigureKestrel(o => o.Limits.MaxRequestBodySize = 262144);
builder.Services.Configure<Microsoft.AspNetCore.Builder.IISServerOptions>(o => o.MaxRequestBodySize = 262144);
var evaluation = EvaluationHosting.Configure(builder, args);
var local = builder.Environment.IsDevelopment() || builder.Environment.IsEnvironment("Testing");
if (!local && evaluation is null) throw new InvalidOperationException("Configure production email, protected media and deployment before public operation.");
builder.Services.AddInfrastructure(builder.Configuration);
if (!builder.Environment.IsEnvironment("Testing")) builder.Services.AddHostedService<VerificationEmailWorker>();
builder.Services.AddAuthorization();
builder.Services.AddProblemDetails();
builder.Services.Configure<Microsoft.AspNetCore.Http.Features.FormOptions>(o => o.MultipartBodyLengthLimit = 55 * 1024 * 1024);
if (builder.Environment.IsDevelopment() && builder.Configuration.GetValue<bool>("Development:StartWeb"))
    builder.Services.AddHostedService<DevelopmentWebHost>();
builder.Services.ConfigureHttpJsonOptions(o => o.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.ConfigureApplicationCookie(o => {
    o.Cookie.Name = "buzzup.session"; o.Cookie.HttpOnly = true; o.Cookie.SameSite = SameSiteMode.Strict;
    o.Cookie.SecurePolicy = local ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
    o.ExpireTimeSpan = TimeSpan.FromDays(7); o.SlidingExpiration = true;
    o.Events.OnRedirectToLogin = c => { c.Response.StatusCode = 401; return Task.CompletedTask; };
    o.Events.OnRedirectToAccessDenied = c => { c.Response.StatusCode = 403; return Task.CompletedTask; };
});
builder.Services.AddAntiforgery(o => { o.HeaderName = "X-CSRF-TOKEN"; o.Cookie.Name = "buzzup.csrf";
    o.Cookie.SameSite = SameSiteMode.Strict; o.Cookie.SecurePolicy = local ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always; });
builder.Services.AddRateLimiter(o => {
    o.RejectionStatusCode = 429;
    o.AddPolicy("account-security", c => RateLimitPartition.GetFixedWindowLimiter(c.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value ?? c.Connection.RemoteIpAddress?.ToString() ?? "local", _ => new FixedWindowRateLimiterOptions { PermitLimit=60, Window=TimeSpan.FromMinutes(1), QueueLimit=0 }));
    o.AddPolicy("notification-streams", c => RateLimitPartition.GetConcurrencyLimiter(c.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value ?? c.Connection.RemoteIpAddress?.ToString() ?? "local", _ => new ConcurrencyLimiterOptions { PermitLimit=16,QueueLimit=0 }));
    o.AddPolicy("activity", c => RateLimitPartition.GetFixedWindowLimiter(c.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value ?? c.Connection.RemoteIpAddress?.ToString() ?? "local", _ => new FixedWindowRateLimiterOptions { PermitLimit=240, Window=TimeSpan.FromMinutes(1), QueueLimit=0 }));
    o.AddPolicy("uploads", c => RateLimitPartition.GetFixedWindowLimiter(c.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value ?? c.Connection.RemoteIpAddress?.ToString() ?? "local", _ => new FixedWindowRateLimiterOptions { PermitLimit=12, Window=TimeSpan.FromMinutes(1), QueueLimit=0 }));
    o.AddPolicy("auth", c => RateLimitPartition.GetFixedWindowLimiter(c.Connection.RemoteIpAddress?.ToString() ?? "local",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 20, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
});
var app = builder.Build();
if (evaluation is not null) { app.UseEvaluationSecurity(); app.UseHsts(); }
app.UseExceptionHandler(handler => handler.Run(async context => {
    var exception = context.Features.Get<IExceptionHandlerFeature>()?.Error;
    var code = exception is RuleViolation rule ? rule.Code : "service_unavailable";
    var status = code is "post_unavailable" or "profile_unavailable" or "media_unavailable" or "comment_unavailable" or "notification_unavailable" ? 404 : code == "not_owner" ? 403 : code is "idempotency_conflict" or "comment_changed" or "profile_changed" or "post_changed" ? 409 : code == "media_too_large" ? 413 : code is "gif_not_configured" or "gif_service_unavailable" or "gif_rate_limited" or "media_processor_unavailable" or "media_processing_timeout" ? 503 : exception is RuleViolation ? 400 : 503;
    await Results.Problem(statusCode: status, title: "The request could not be completed.",
        extensions: new Dictionary<string, object?> { ["code"] = code, ["traceId"] = context.TraceIdentifier }).ExecuteAsync(context);
}));
app.Use(async (context, next) => {
    // Cookie authentication can replace cache headers at response start. Restore
    // no-transform last so the web proxy does not buffer compressed SSE frames.
    context.Response.OnStarting(() => {
        if (context.Response.ContentType?.StartsWith("text/event-stream", StringComparison.OrdinalIgnoreCase) == true)
            context.Response.Headers.CacheControl = "no-cache, no-store, no-transform";
        return Task.CompletedTask;
    });
    context.Response.Headers.CacheControl = "no-cache, no-store";
    context.Response.Headers.Pragma = "no-cache";
    context.Response.Headers.XContentTypeOptions = "nosniff";
    context.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
    await next();
});
app.UseAuthentication(); app.UseAuthorization(); app.UseRateLimiter();
app.Use(async(context,next)=>{if(context.Request.Path=="/api/v1/media/uploads"&&HttpMethods.IsPost(context.Request.Method)){var feature=context.Features.Get<Microsoft.AspNetCore.Http.Features.IHttpMaxRequestBodySizeFeature>();if(feature is not null&&!feature.IsReadOnly)feature.MaxRequestBodySize=55*1024*1024;}await next();});
app.Use(async (context, next) => {
    if (context.Request.Path.StartsWithSegments("/api") && !HttpMethods.IsGet(context.Request.Method) && !HttpMethods.IsHead(context.Request.Method)) {
        try { await context.RequestServices.GetRequiredService<IAntiforgery>().ValidateRequestAsync(context); }
        catch (AntiforgeryValidationException) {
            await Results.Problem(statusCode: 400, extensions: new Dictionary<string, object?> { ["code"] = "csrf_invalid" }).ExecuteAsync(context); return;
        }
    }
    await next();
});
app.MapGet("/health/live", () => Results.Ok(new { status = "ok" }));
app.MapGet("/health/ready", async (BuzzUpDbContext db, CancellationToken ct) =>
    await db.Database.CanConnectAsync(ct) ? Results.Ok(new { status = "ready" }) : Results.StatusCode(503));
app.MapBuzzUp();
app.MapAccountSecurity();
app.MapSocialExperience();
app.MapDiscovery();
app.MapNotifications();
app.MapNotificationStream();
app.MapLegal();
app.MapGifs();
if (app.Environment.IsDevelopment() && builder.Configuration.GetValue<bool>("Development:InitializeDatabase")) {
    await using var scope = app.Services.CreateAsyncScope();
    var db = scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>();
    await db.Database.MigrateAsync();
}
app.Run();
public partial class Program { }
