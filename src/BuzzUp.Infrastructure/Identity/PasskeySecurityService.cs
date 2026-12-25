using System.Text.Json;
using BuzzUp.Application;
using BuzzUp.Domain.Common;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
namespace BuzzUp.Infrastructure.Identity;
public sealed class PasskeySecurityService(UserManager<Account> users,SignInManager<Account> signIn,IdentitySecurityService security,SignInProtection protection,IClock clock):IPasskeyAccounts
{
 private static void Validate(string credential){
  if(string.IsNullOrWhiteSpace(credential)||credential.Length>65536)throw new RuleViolation("passkey_invalid");
  try{using var json=JsonDocument.Parse(credential);var root=json.RootElement;if(root.ValueKind!=JsonValueKind.Object||!root.TryGetProperty("type",out var type)||type.ValueKind!=JsonValueKind.String||type.GetString()!="public-key"||!root.TryGetProperty("id",out var id)||id.ValueKind!=JsonValueKind.String||!root.TryGetProperty("response",out var response)||response.ValueKind!=JsonValueKind.Object)throw new RuleViolation("passkey_invalid");}catch(JsonException){throw new RuleViolation("passkey_invalid");}
 }
 public async Task<string> CreateOptionsAsync(Guid actor,SecurityProof proof,CancellationToken ct){var u=await security.RequireAsync(actor,proof);if((await users.GetPasskeysAsync(u)).Count>=10)throw new RuleViolation("passkey_limit");return await signIn.MakePasskeyCreationOptionsAsync(new(){Id=u.Id.ToString(),Name=u.UserName!,DisplayName=u.UserName!});}
 public async Task AddAsync(Guid actor,string credential,string name,CancellationToken ct){
  Validate(credential);var u=await users.FindByIdAsync(actor.ToString())??throw new RuleViolation("session_required");if(!u.EmailConfirmed||u.Status!="active")throw new RuleViolation("security_proof_invalid");if((name?.Length??0)>60||(await users.GetPasskeysAsync(u)).Count>=10)throw new RuleViolation("passkey_invalid");PasskeyAttestationResult result;try{result=await signIn.PerformPasskeyAttestationAsync(credential);}catch(Exception ex)when(ex is InvalidOperationException or PasskeyException or JsonException){throw new RuleViolation("passkey_invalid");}
  if(!result.Succeeded||result.UserEntity.Id!=u.Id.ToString())throw new RuleViolation("passkey_invalid");result.Passkey.Name=string.IsNullOrWhiteSpace(name)?"Passkey":name.Trim();if(!(await users.AddOrUpdatePasskeyAsync(u,result.Passkey)).Succeeded)throw new RuleViolation("security_change_failed");
 }
 public async Task RemoveAsync(Guid actor,string id,SecurityProof proof,CancellationToken ct){var u=await security.RequireAsync(actor,proof);byte[] key;try{key=WebEncoders.Base64UrlDecode(id);}catch(FormatException){throw new RuleViolation("passkey_invalid");}if((await users.GetPasskeysAsync(u)).All(k=>!k.CredentialId.SequenceEqual(key)))throw new RuleViolation("passkey_invalid");if(!(await users.RemovePasskeyAsync(u,key)).Succeeded)throw new RuleViolation("security_change_failed");}
 public Task<string> RequestOptionsAsync(CancellationToken ct)=>signIn.MakePasskeyRequestOptionsAsync(null);
 public async Task<AuthOutcome> SignInAsync(string credential,CancellationToken ct){Validate(credential);SignInResult result;try{result=await signIn.PasskeySignInAsync(credential);}catch(Exception ex)when(ex is InvalidOperationException or PasskeyException or JsonException){return new(false,"passkey_invalid");}if(result.Succeeded){var u=await users.GetUserAsync(signIn.Context.User);if(u is not null){u.LastLoginAt=clock.UtcNow;await users.UpdateAsync(u);protection.RememberDevice(u.Id);}}return new(result.Succeeded,result.RequiresTwoFactor?"two_factor_required":result.IsLockedOut?"login_throttled":result.IsNotAllowed?"passkey_not_allowed":result.Succeeded?null:"passkey_invalid");}
}
