using System.Security.Claims;
using BuzzUp.Application;
namespace BuzzUp.Api;
internal static class AccountSecurityEndpoints
{
 private static Guid Actor(ClaimsPrincipal user)=>Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);
 private sealed record TwoFactorLogin(string Code,bool Recovery=false);
 private sealed record PasskeyWrite(string Credential,string Name);
 private sealed record CredentialRequest(string Credential);
 public static void MapAccountSecurity(this WebApplication app){
  var api=app.MapGroup("/api/v1").RequireRateLimiting("account-security");
  api.MapGet("/me/security",async(ClaimsPrincipal u,IAccountSecurity s,CancellationToken ct)=>Results.Ok(await s.OverviewAsync(Actor(u),ct))).RequireAuthorization();
  api.MapPost("/me/security/authenticator/setup",async(ClaimsPrincipal u,SecurityProof proof,IAccountSecurity s,CancellationToken ct)=>Results.Ok(await s.SetupAsync(Actor(u),proof,ct))).RequireAuthorization();
  api.MapPost("/me/security/authenticator/enable",async(ClaimsPrincipal u,SecurityProof proof,IAccountSecurity s,CancellationToken ct)=>Results.Ok(new{codes=await s.EnableAsync(Actor(u),proof,ct)})).RequireAuthorization();
  api.MapPost("/me/security/authenticator/disable",async(ClaimsPrincipal u,SecurityProof proof,IAccountSecurity s,CancellationToken ct)=>{await s.DisableAsync(Actor(u),proof,ct);return Results.NoContent();}).RequireAuthorization();
  api.MapPost("/me/security/recovery-codes",async(ClaimsPrincipal u,SecurityProof proof,IAccountSecurity s,CancellationToken ct)=>Results.Ok(new{codes=await s.RecoveryCodesAsync(Actor(u),proof,ct)})).RequireAuthorization();
  api.MapPost("/me/security/sessions/close-others",async(ClaimsPrincipal u,IAccountSecurity s,CancellationToken ct)=>{await s.CloseOtherSessionsAsync(Actor(u),ct);return Results.NoContent();}).RequireAuthorization();
  api.MapPost("/me/deletion",async(ClaimsPrincipal u,SecurityProof proof,IAccountSecurity s,CancellationToken ct)=>{await s.RequestDeletionAsync(Actor(u),proof,ct);return Results.NoContent();}).RequireAuthorization();
  api.MapPost("/auth/two-factor/cancel",async(IAccountSecurity s)=>{await s.CancelLoginAsync();return Results.NoContent();});
  api.MapPost("/auth/two-factor",async(TwoFactorLogin r,IAccountSecurity s,CancellationToken ct)=>{var result=await s.CompleteLoginAsync(r.Code,r.Recovery,ct);return result.Success?Results.NoContent():Results.BadRequest(new{code=result.Code});}).RequireRateLimiting(BuzzUp.Api.Hosting.RateLimits.Auth);
  api.MapPost("/me/security/passkeys/options",async(ClaimsPrincipal u,SecurityProof r,IPasskeyAccounts s,CancellationToken ct)=>Results.Content(await s.CreateOptionsAsync(Actor(u),r,ct),"application/json")).RequireAuthorization();
  api.MapPost("/me/security/passkeys",async(ClaimsPrincipal u,PasskeyWrite r,IPasskeyAccounts s,CancellationToken ct)=>{await s.AddAsync(Actor(u),r.Credential,r.Name,ct);return Results.NoContent();}).RequireAuthorization();
  api.MapPost("/me/security/passkeys/{id}/remove",async(string id,ClaimsPrincipal u,SecurityProof r,IPasskeyAccounts s,CancellationToken ct)=>{await s.RemoveAsync(Actor(u),id,r,ct);return Results.NoContent();}).RequireAuthorization();
  api.MapPost("/auth/passkeys/options",async(IPasskeyAccounts s,CancellationToken ct)=>Results.Content(await s.RequestOptionsAsync(ct),"application/json")).RequireRateLimiting(BuzzUp.Api.Hosting.RateLimits.Auth);
  api.MapPost("/auth/passkeys/login",async(CredentialRequest r,IPasskeyAccounts s,CancellationToken ct)=>{var result=await s.SignInAsync(r.Credential,ct);return result.Success?Results.NoContent():Results.BadRequest(new{code=result.Code});}).RequireRateLimiting(BuzzUp.Api.Hosting.RateLimits.Auth);
 }
}
