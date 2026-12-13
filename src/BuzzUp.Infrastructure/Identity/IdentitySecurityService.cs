using Microsoft.AspNetCore.Authentication;
using BuzzUp.Application;
using BuzzUp.Domain.Common;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
namespace BuzzUp.Infrastructure.Identity;
public sealed class IdentitySecurityService(UserManager<Account> users,SignInManager<Account> signIn,IClock clock):IAccountSecurity
{
 internal async Task<Account> RequireAsync(Guid actor,SecurityProof proof,bool verifyTwoFactor=true){
  if(proof is null)throw new RuleViolation("security_proof_invalid");
  var user=await users.FindByIdAsync(actor.ToString())??throw new RuleViolation("session_required");
  if(proof.Password is null||proof.Password.Length>128)throw new RuleViolation("security_proof_invalid");
  var checkedPassword=await signIn.CheckPasswordSignInAsync(user,proof.Password,true);
  if(!checkedPassword.Succeeded)throw new RuleViolation(checkedPassword.IsLockedOut?"account_locked":"security_proof_invalid");
  if(verifyTwoFactor&&await users.GetTwoFactorEnabledAsync(user)&&!await ValidCode(user,proof.Code)){
   if(string.IsNullOrWhiteSpace(proof.Code)||proof.Code.Length>30||!(await users.RedeemTwoFactorRecoveryCodeAsync(user,proof.Code.Trim())).Succeeded){await users.AccessFailedAsync(user);throw new RuleViolation("security_code_invalid");}
  }
  return user;
 }
 private async Task<bool> ValidCode(Account user,string? code){if(string.IsNullOrWhiteSpace(code)||code.Length>30)return false;var clean=code.Replace(" ","").Replace("-","");return await users.VerifyTwoFactorTokenAsync(user,users.Options.Tokens.AuthenticatorTokenProvider,clean);}
 private async Task Refresh(Account user){user.UpdatedAt=clock.UtcNow;await users.UpdateSecurityStampAsync(user);await signIn.RefreshSignInAsync(user);}
 private static void Check(IdentityResult result){if(!result.Succeeded)throw new RuleViolation("security_change_failed");}
 public async Task<SecurityOverview> OverviewAsync(Guid actor,CancellationToken ct){
  var u=await users.FindByIdAsync(actor.ToString())??throw new RuleViolation("session_required");var keys=await users.GetPasskeysAsync(u);
  return new(await users.GetTwoFactorEnabledAsync(u),await users.CountRecoveryCodesAsync(u),keys.Select(k=>new PasskeySummary(WebEncoders.Base64UrlEncode(k.CredentialId),k.Name??"Passkey",k.CreatedAt)).ToArray(),u.CreatedAt,u.LastLoginAt,u.EmailConfirmed);
 }
 public async Task<AuthenticatorSetup> SetupAsync(Guid actor,SecurityProof proof,CancellationToken ct){
  var u=await RequireAsync(actor,proof,false);if(await users.GetTwoFactorEnabledAsync(u))throw new RuleViolation("two_factor_already_enabled");
  var key=await users.GetAuthenticatorKeyAsync(u);if(string.IsNullOrEmpty(key)){Check(await users.ResetAuthenticatorKeyAsync(u));await signIn.RefreshSignInAsync(u);key=await users.GetAuthenticatorKeyAsync(u);}
  return new(key!,"otpauth://totp/BuzzUp:"+Uri.EscapeDataString(u.Email!)+"?secret="+key+"&issuer=BuzzUp&digits=6&period=30");
 }
 public async Task<IReadOnlyList<string>> EnableAsync(Guid actor,SecurityProof proof,CancellationToken ct){
  var u=await RequireAsync(actor,proof,false);if(await users.GetTwoFactorEnabledAsync(u))throw new RuleViolation("two_factor_already_enabled");
  if(!await ValidCode(u,proof.Code))throw new RuleViolation("security_code_invalid");Check(await users.SetTwoFactorEnabledAsync(u,true));var codes=(await users.GenerateNewTwoFactorRecoveryCodesAsync(u,10))?.ToArray()??throw new RuleViolation("security_change_failed");await Refresh(u);return codes;
 }
 public async Task DisableAsync(Guid actor,SecurityProof proof,CancellationToken ct){var u=await RequireAsync(actor,proof);Check(await users.SetTwoFactorEnabledAsync(u,false));Check(await users.ResetAuthenticatorKeyAsync(u));await users.GenerateNewTwoFactorRecoveryCodesAsync(u,0);await Refresh(u);}
 public async Task<IReadOnlyList<string>> RecoveryCodesAsync(Guid actor,SecurityProof proof,CancellationToken ct){var u=await RequireAsync(actor,proof);if(!await users.GetTwoFactorEnabledAsync(u))throw new RuleViolation("two_factor_not_enabled");var codes=(await users.GenerateNewTwoFactorRecoveryCodesAsync(u,10))?.ToArray()??throw new RuleViolation("security_change_failed");await Refresh(u);return codes;}
 public Task CancelLoginAsync()=>signIn.Context.SignOutAsync(IdentityConstants.TwoFactorUserIdScheme);
 public async Task<AuthOutcome> CompleteLoginAsync(string code,bool recovery,CancellationToken ct){
  if(string.IsNullOrWhiteSpace(code)||code.Length>30)return new(false,"security_code_invalid");var pending=await signIn.GetTwoFactorAuthenticationUserAsync();if(pending is null)return new(false,"two_factor_expired");
  var result=recovery?await signIn.TwoFactorRecoveryCodeSignInAsync(code.Trim()):await signIn.TwoFactorAuthenticatorSignInAsync(code.Replace(" ","").Replace("-",""),false,false);
  if(result.Succeeded){pending.LastLoginAt=clock.UtcNow;await users.UpdateAsync(pending);}
  return new(result.Succeeded,result.IsLockedOut?"account_locked":result.Succeeded?null:"security_code_invalid");
 }
}
