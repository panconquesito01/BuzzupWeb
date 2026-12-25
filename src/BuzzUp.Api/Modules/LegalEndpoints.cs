using System.Security.Claims;
using BuzzUp.Application;
namespace BuzzUp.Api;
internal static class LegalEndpoints
{
 public static void MapLegal(this WebApplication app)
 {
  var api=app.MapGroup("/api/v1").RequireRateLimiting(BuzzUp.Api.Hosting.RateLimits.General);api.MapGet("/legal/current",(ILegalPolicy p)=>Results.Content(p.CatalogJson,"application/json; charset=utf-8"));
  api.MapGet("/me/agreements",async(ClaimsPrincipal u,IAgreementStore store,CancellationToken ct)=>Results.Ok(await store.HistoryAsync(Guid.Parse(u.FindFirstValue(ClaimTypes.NameIdentifier)!),ct))).RequireAuthorization();
  api.MapPost("/me/agreements",async(AcceptAgreements r,ClaimsPrincipal u,IAgreementStore store,CancellationToken ct)=>{await store.AcceptAsync(Guid.Parse(u.FindFirstValue(ClaimTypes.NameIdentifier)!),r.Agreements,r.Locale,ct);return Results.NoContent();}).RequireAuthorization();
 }
 private sealed record AcceptAgreements(RegistrationAgreements Agreements,string Locale="es");
}
internal sealed class LegalAgreementFilter:IEndpointFilter
{
 public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context,EndpointFilterDelegate next)
 {
  if(Guid.TryParse(context.HttpContext.User.FindFirstValue(ClaimTypes.NameIdentifier),out var actor)&&!await context.HttpContext.RequestServices.GetRequiredService<IAgreementStore>().HasCurrentAsync(actor,context.HttpContext.RequestAborted))
   return Results.Problem(statusCode:409,extensions:new Dictionary<string,object?>{["code"]="agreements_required"});
  return await next(context);
 }
}
