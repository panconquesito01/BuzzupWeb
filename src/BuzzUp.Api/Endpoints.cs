using System.Security.Claims;
using BuzzUp.Api.Hosting;
using BuzzUp.Application;
using BuzzUp.Domain.Moderation;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.Extensions.Options;
using BuzzUp.Infrastructure.Email;

namespace BuzzUp.Api;

internal static class Endpoints
{
    private static Guid Actor(ClaimsPrincipal user) => Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);
    private static Guid? Viewer(ClaimsPrincipal user) => Guid.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;
    private static IResult Failure(string? code, int status = 400) => Results.Problem(statusCode: status, extensions: new Dictionary<string, object?> { ["code"] = code });
    public static void MapBuzzUp(this WebApplication app)
    {
        var api = app.MapGroup("/api/v1").RequireRateLimiting(RateLimits.General);
        api.MapGet("/security/csrf", (HttpContext c, IAntiforgery csrf) => Results.Ok(new { token = csrf.GetAndStoreTokens(c).RequestToken }));
        api.MapPost("/auth/register", async (RegisterRequest r, AccountUseCases a, IOptions<EmailOptions> email, CancellationToken ct) =>
        { var x = await a.RegisterAsync(r, ct); return x.Success ? Results.Accepted(value: new { verificationRequired = true, emailDelivery = email.Value.Provider.ToLowerInvariant() }) : Failure(x.Code, 409); }).RequireRateLimiting(RateLimits.Register).PausedBy(SiteSwitch.Registration);
        api.MapPost("/auth/resend-confirmation", async (ResendConfirmationRequest r, IAccounts accounts, IOptions<EmailOptions> email, CancellationToken ct) =>
        {
            await accounts.ResendConfirmationAsync(r, ct);
            return Results.Accepted(value: new { emailDelivery = email.Value.Provider.ToLowerInvariant() });
        }).RequireRateLimiting(RateLimits.Auth);
        api.MapPost("/auth/recover-password", async (RecoverPasswordRequest r, IPasswordRecovery recovery, IOptions<EmailOptions> email, CancellationToken ct) =>
        { await recovery.RequestAsync(r, ct); return Results.Accepted(value: new { emailDelivery = email.Value.Provider.ToLowerInvariant() }); }).RequireRateLimiting(RateLimits.Auth);
        api.MapPost("/auth/reset-password", async (ResetPasswordRequest r, IPasswordRecovery recovery, CancellationToken ct) =>
        { var result = await recovery.ResetAsync(r, ct); return result.Success ? Results.NoContent() : Failure(result.Code); }).RequireRateLimiting(RateLimits.Auth);
        api.MapPost("/auth/confirm-email", async (ConfirmEmailRequest r, IAccounts a, CancellationToken ct) =>
        { var x = await a.ConfirmEmailAsync(r, ct); return x.Success ? Results.NoContent() : Failure(x.Code); }).RequireRateLimiting(RateLimits.Auth);
        api.MapPost("/auth/login", async (LoginRequest r, IAccounts a, CancellationToken ct) =>
        { var x = await a.LoginAsync(r, ct); return x.Success ? Results.NoContent() : Failure(x.Code); }).RequireRateLimiting(RateLimits.Auth);
        api.MapPost("/auth/logout", async (IAccounts a) => { await a.LogoutAsync(); return Results.NoContent(); }).RequireAuthorization();
        api.MapGet("/me", async (ClaimsPrincipal u, IAccounts a, CancellationToken ct) => Results.Ok(await a.GetMeAsync(Actor(u), ct))).RequireAuthorization();
        api.MapPut("/me/profile", async (UpdateProfile r, ClaimsPrincipal u, ProfileUseCases p, CancellationToken ct) =>
        { await p.UpdateAsync(Actor(u), r.Bio, r.ShowRealName, r.FirstName, r.LastName, r.BirthDate, ct,r.AvatarId,r.CoverId,r.ReplacePictures,r.Details,r.ExpectedRevision); return Results.NoContent(); }).RequireAuthorization();
        api.MapGet("/profiles/{username}", async (string username, ClaimsPrincipal u, ISocialStore s, CancellationToken ct) =>
        { var p = await s.GetProfileAsync(username, Viewer(u), ct); return p is null ? Results.NotFound() : Results.Ok(p); });
        api.MapGet("/suggestions", async (ClaimsPrincipal u, ISocialStore s, CancellationToken ct) => Results.Ok(await s.SuggestionsAsync(Viewer(u), ct)));
        api.MapPut("/relationships/{id:guid}/follow", async (Guid id, SetValue r, ClaimsPrincipal u, ProfileUseCases p, CancellationToken ct) =>
        { await p.FollowAsync(Actor(u), id, r.Value, ct); return Results.NoContent(); }).RequireAuthorization().AddEndpointFilter<LegalAgreementFilter>().RequireRateLimiting(RateLimits.Follow);
        api.MapGet("/feed", async (string? kind, string? topic, string? query, string? cursor, ClaimsPrincipal u, ISocialStore s, CancellationToken ct) =>
        { var viewer = Viewer(u); if ((kind is "following" or "saved") && viewer is null) return Results.Unauthorized();
            return Results.Ok(await s.ReadFeedAsync(viewer, kind ?? "discover", topic, query, cursor, ct)); }).RequireRateLimiting(RateLimits.Search);
        api.MapPost("/posts", async (CreatePostRequest r, ClaimsPrincipal u, PostUseCases p, CancellationToken ct) =>
        { var x = await p.PublishAsync(Actor(u), r, ct); return Results.Created($"/api/v1/posts/{x.Id}", x); }).RequireAuthorization().AddEndpointFilter<LegalAgreementFilter>().RequireRateLimiting(RateLimits.Publish).PausedBy(SiteSwitch.Publishing);
        api.MapGet("/posts/{id:guid}", async (Guid id, ClaimsPrincipal u, ISocialStore s, CancellationToken ct) =>
        { var p = await s.ReadPostAsync(id, Viewer(u), ct); return p is null ? Results.NotFound() : Results.Ok(p); });
        api.MapPut("/posts/{id:guid}", async (Guid id, EditPostRequest r, ClaimsPrincipal u, EditPostUseCase edit, CancellationToken ct) =>
            Results.Ok(await edit.ExecuteAsync(id, Actor(u), r, ct))).RequireAuthorization().AddEndpointFilter<LegalAgreementFilter>().RequireRateLimiting(RateLimits.Publish).PausedBy(SiteSwitch.Publishing);
        api.MapDelete("/posts/{id:guid}", async (Guid id, ClaimsPrincipal u, PostUseCases p, CancellationToken ct) =>
        { await p.WithdrawAsync(id, Actor(u), ct); return Results.NoContent(); }).RequireAuthorization().AddEndpointFilter<LegalAgreementFilter>();
        api.MapGet("/posts/{id:guid}/replies", async (Guid id, ClaimsPrincipal u, PostUseCases p, ISocialStore s, CancellationToken ct) =>
        { await p.RequireAccessAsync(id, Viewer(u), ct); return Results.Ok(await s.ReadRepliesAsync(id, ct)); });
        api.MapPost("/posts/{id:guid}/replies", async (Guid id, ReplyRequest r, ClaimsPrincipal u, PostUseCases p, CancellationToken ct) =>
        { await p.ReplyAsync(id, Actor(u), r.Body, ct); return Results.NoContent(); }).RequireAuthorization().AddEndpointFilter<LegalAgreementFilter>().RequireRateLimiting(RateLimits.Comment).PausedBy(SiteSwitch.Publishing);
        api.MapPut("/posts/{id:guid}/like", async (Guid id, SetValue r, ClaimsPrincipal u, PostUseCases p, CancellationToken ct) =>
        { await p.LikeAsync(id, Actor(u), r.Value, ct); return Results.NoContent(); }).RequireAuthorization().AddEndpointFilter<LegalAgreementFilter>().RequireRateLimiting(RateLimits.React);
        api.MapPut("/posts/{id:guid}/saved", async (Guid id, SetValue r, ClaimsPrincipal u, PostUseCases p, CancellationToken ct) =>
        { await p.SaveAsync(id, Actor(u), r.Value, ct); return Results.NoContent(); }).RequireAuthorization().AddEndpointFilter<LegalAgreementFilter>().RequireRateLimiting(RateLimits.React);
    }
    private sealed record SetValue(bool Value);
    private sealed record ReplyRequest(string Body);
    private sealed record UpdateProfile(string Bio, bool ShowRealName, string? FirstName = null, string? LastName = null, DateOnly? BirthDate = null,Guid? AvatarId=null,Guid? CoverId=null,bool ReplacePictures=false,BuzzUp.Domain.Profiles.ProfileDetails? Details=null,int? ExpectedRevision=null);
}
