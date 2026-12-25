using System.Text.Json.Serialization;
using BuzzUp.Api;
using BuzzUp.Api.Hosting;
using BuzzUp.Infrastructure;
using BuzzUp.Infrastructure.Persistence;
using BuzzUp.Infrastructure.Email;
using BuzzUp.Infrastructure.Identity;
using BuzzUp.Infrastructure.Maintenance;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.ConfigureKestrel(o => o.Limits.MaxRequestBodySize = 262144);
builder.Services.Configure<Microsoft.AspNetCore.Builder.IISServerOptions>(o => o.MaxRequestBodySize = 262144);
var evaluation = EvaluationHosting.Configure(builder, args);
var local = builder.Environment.IsDevelopment() || builder.Environment.IsEnvironment("Testing");
if (!local && evaluation is null) throw new InvalidOperationException("Configure production email, protected media and deployment before public operation.");
builder.Services.AddInfrastructure(builder.Configuration);
if (!builder.Environment.IsEnvironment("Testing")) {
    builder.Services.AddHostedService<VerificationEmailWorker>();
    builder.Services.AddHostedService<MaintenanceWorker>();
}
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
    AccountSessions.Attach(o);
});
builder.Services.AddAntiforgery(o => { o.HeaderName = "X-CSRF-TOKEN"; o.Cookie.Name = "buzzup.csrf";
    o.Cookie.SameSite = SameSiteMode.Strict; o.Cookie.SecurePolicy = local ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always; });
builder.Services.AddBuzzUpRateLimits(builder.Configuration);
var app = builder.Build();
if (evaluation is not null) { app.UseEvaluationSecurity(); app.UseHsts(); }
FailureResponses.Use(app);
app.UseClientAddress(builder.Configuration, local);
app.Use(async (context, next) => {
    // Cookie authentication can replace cache headers at response start. Restore
    // no-transform last so the web proxy does not buffer compressed SSE frames.
    context.Response.OnStarting(() => {
        if (context.Response.ContentType?.StartsWith("text/event-stream", StringComparison.OrdinalIgnoreCase) == true)
            context.Response.Headers.CacheControl = "no-cache, no-store, no-transform";
        // The web site forwards these responses without adding its own headers.
        // Files and data must never run as a page, even when opened directly.
        context.Response.Headers.XContentTypeOptions = "nosniff";
        context.Response.Headers.XFrameOptions = "DENY";
        context.Response.Headers.ContentSecurityPolicy = "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'";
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
app.MapSafety();
if (app.Environment.IsDevelopment() && builder.Configuration.GetValue<bool>("Development:InitializeDatabase")) {
    await using var scope = app.Services.CreateAsyncScope();
    var db = scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>();
    await db.Database.MigrateAsync();
}
else if (evaluation is not null) {
    // Each deployment brings the hosted database up to date. If that fails, the API does not start.
    await using var scope = app.Services.CreateAsyncScope();
    await DatabaseUpgrade.ApplyAsync(scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>(), app.Logger, Path.Combine(evaluation.PrivateRoot, "database-updates.log"));
}
app.Run();
public partial class Program { }
