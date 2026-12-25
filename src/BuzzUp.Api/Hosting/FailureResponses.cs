using BuzzUp.Domain.Common;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.EntityFrameworkCore;
using Npgsql;
namespace BuzzUp.Api.Hosting;

/// <summary>Turns failures into stable codes. Invalid input is the caller's error, not an outage.</summary>
internal static class FailureResponses
{
    public static (int Status, string Code) Describe(Exception? exception) => exception switch
    {
        RuleViolation rule => (StatusOf(rule.Code), rule.Code),
        BadHttpRequestException { StatusCode: 413 } => (413, "media_too_large"),
        BadHttpRequestException bad => (bad.StatusCode, "request_invalid"),
        DbUpdateException { InnerException: PostgresException inner } => Describe(inner),
        // Characters the database cannot store, or text longer than its column.
        PostgresException { SqlState: "22021" or "22P05" or "22001" } => (400, "request_invalid"),
        _ => (503, "service_unavailable")
    };
    private static int StatusOf(string code) => code switch
    {
        "post_unavailable" or "profile_unavailable" or "media_unavailable" or "comment_unavailable" or "notification_unavailable" or "report_target_unavailable" => 404,
        "not_owner" or "moderator_protected" => 403,
        "idempotency_conflict" or "comment_changed" or "profile_changed" or "post_changed" => 409,
        "media_too_large" => 413,
        "daily_post_limit" or "media_daily_quota" => 429,
        "gif_not_configured" or "gif_service_unavailable" or "gif_rate_limited" or "media_processor_unavailable" or "media_processing_timeout"
            or "media_queue_full" or "media_storage_full" or "registration_paused" or "uploads_paused" or "publishing_paused" => 503,
        _ => 400
    };
    public static void Use(IApplicationBuilder app) => app.UseExceptionHandler(handler => handler.Run(async context =>
    {
        var (status, code) = Describe(context.Features.Get<IExceptionHandlerFeature>()?.Error);
        await Results.Problem(statusCode: status, title: "The request could not be completed.",
            extensions: new Dictionary<string, object?> { ["code"] = code, ["traceId"] = context.TraceIdentifier }).ExecuteAsync(context);
    }));
}
