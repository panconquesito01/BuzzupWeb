using System.Security.Claims;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
namespace BuzzUp.Infrastructure.Identity;

/// <summary>Applies account status to every way of signing in and to every authenticated request.</summary>
public sealed class AccountSignInManager(UserManager<Account> users, IHttpContextAccessor context, IUserClaimsPrincipalFactory<Account> claims,
    IOptions<IdentityOptions> options, ILogger<SignInManager<Account>> logger, IAuthenticationSchemeProvider schemes, IUserConfirmation<Account> confirmation)
    : SignInManager<Account>(users, context, claims, options, logger, schemes, confirmation)
{
    public override async Task<bool> CanSignInAsync(Account user) => user.Status == AccountStatus.Active && await base.CanSignInAsync(user);
    public override async Task<Account?> ValidateSecurityStampAsync(ClaimsPrincipal? principal)
    {
        var user = await base.ValidateSecurityStampAsync(principal);
        return user?.Status == AccountStatus.Active ? user : null;
    }
    /// <summary>Continues after the caller verified the password: signs in, or asks for the second factor.</summary>
    public Task<SignInResult> ContinueAfterPasswordAsync(Account user, bool persistent) => SignInOrTwoFactorAsync(user, persistent);
}
