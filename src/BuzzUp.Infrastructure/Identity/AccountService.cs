using System.Text;
using BuzzUp.Application;
using BuzzUp.Domain.Profiles;
using BuzzUp.Domain.Legal;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.Extensions.Logging;
using BuzzUp.Infrastructure.Email;
using Npgsql;

namespace BuzzUp.Infrastructure.Identity;

public sealed class AccountService(UserManager<Account> users, SignInManager<Account> signIn,
    BuzzUpDbContext db, VerificationEmailQueue queue, IOptions<EmailOptions> emailOptions,
    VerificationEmailDispatcher dispatcher, IClock clock,ILegalPolicy legal, ILogger<AccountService> logger) : IAccounts
{
    public async Task<AuthOutcome> CreateAsync(MemberProfile profile, string email, string password, CancellationToken ct, string locale = "es",RegistrationAgreements? agreements=null)
    {
        legal.Validate(agreements);
        Guid eventId;
        await using (var transaction = await db.Database.BeginTransactionAsync(ct))
        {
            var user = new Account { Id = profile.Id, Email = email, UserName = profile.Username, AcceptedTerms = true,CreatedAt=clock.UtcNow,UpdatedAt=clock.UtcNow };
            try
            {
                var result = await users.CreateAsync(user, password);
                if (!result.Succeeded)
                {
                    var codes = result.Errors.Select(e => e.Code).ToArray();
                    logger.LogInformation("Registration rejected by Identity: {Codes}.", string.Join(",", codes));
                    return new(false, codes.Contains("DuplicateUserName") ? "username_unavailable" : "registration_unavailable");
                }
                db.Profiles.Add(profile);
                db.AgreementReceipts.Add(AgreementReceipt.Create(profile.Id,legal.Version,legal.ContentHash,locale,clock.UtcNow,agreements!.Terms,agreements.PrivacyRead,agreements.DataAuthorization,agreements.Community));
                eventId = await queue.EnqueueAsync(user, locale, ct);
                await db.SaveChangesAsync(ct);
                await transaction.CommitAsync(ct);
            }
            catch (DbUpdateException e) when (e.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } pg)
            {
                // The database remains the authority when concurrent requests race Identity's checks.
                return new(false, pg.ConstraintName?.Contains("UserName", StringComparison.OrdinalIgnoreCase) == true
                    ? "username_unavailable" : "registration_unavailable");
            }
        }
        if (emailOptions.Value.Provider == "Local") await dispatcher.DispatchNextAsync(ct, eventId);
        return new(true, AccountId: profile.Id);
    }
    public async Task ResendConfirmationAsync(ResendConfirmationRequest request, CancellationToken ct)
    {
        // Same outward response for absent, confirmed and unconfirmed addresses.
        if (string.IsNullOrWhiteSpace(request.Email) || request.Email.Length > 254) return;
        var user = await users.FindByEmailAsync(request.Email.Trim());
        if (user is null || user.EmailConfirmed) return;
        Guid eventId;
        await using (var transaction = await db.Database.BeginTransactionAsync(ct))
        {
            await db.Users.FromSqlInterpolated($"""SELECT * FROM "AspNetUsers" WHERE "Id" = {user.Id} FOR UPDATE""").ToListAsync(ct);
            var since = clock.UtcNow.AddMinutes(-1);
            if (await db.Outbox.AnyAsync(e => e.SubjectId == user.Id && e.Type == VerificationEmailDispatcher.EventType && e.CreatedAt > since, ct)) return;
            eventId = await queue.EnqueueAsync(user, request.Locale, ct);
            await db.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
        }
        if (emailOptions.Value.Provider == "Local") await dispatcher.DispatchNextAsync(ct, eventId);
    }
    public async Task<AuthOutcome> ConfirmEmailAsync(ConfirmEmailRequest r, CancellationToken ct)
    {
        var user = await users.FindByIdAsync(r.AccountId.ToString());
        if (user is null) return new(false, "confirmation_invalid");
        string token;
        try { token = Encoding.UTF8.GetString(WebEncoders.Base64UrlDecode(r.Code)); }
        catch (FormatException) { return new(false, "confirmation_invalid"); }
        var result = await users.ConfirmEmailAsync(user, token);
        return new(result.Succeeded, result.Succeeded ? null : "confirmation_invalid");
    }
    public async Task<AuthOutcome> LoginAsync(LoginRequest r, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(r.Email) || string.IsNullOrEmpty(r.Password) || r.Password.Length > 128) return new(false, "login_invalid");
        var user = await users.FindByEmailAsync(r.Email.Trim());
        if (user is null) return new(false, "login_invalid");
        var result = await signIn.PasswordSignInAsync(user, r.Password, r.Remember, lockoutOnFailure: true);
        if(result.Succeeded){user.LastLoginAt=clock.UtcNow;await users.UpdateAsync(user);}
        return new(result.Succeeded, result.RequiresTwoFactor ? "two_factor_required" : result.IsLockedOut ? "account_locked" : result.IsNotAllowed ? "email_confirmation_required" : result.Succeeded ? null : "login_invalid");
    }
    public Task LogoutAsync() => signIn.SignOutAsync();
    public Task<MyAccount?> GetMeAsync(Guid id, CancellationToken ct) =>
        (from p in db.Profiles.AsNoTracking() join u in db.Users on p.Id equals u.Id where p.Id == id
         select new MyAccount(p.Id, p.Username, p.FirstName, p.LastName, p.BirthDate, u.Email!, p.Bio, p.ShowRealName,p.AvatarId!=null?"/api/v1/media/"+p.AvatarId+(db.MediaAssets.Any(m=>m.Id==p.AvatarId&&m.Kind==BuzzUp.Domain.Media.MediaKind.Gif)?"?animated=1":""):null,p.CoverId!=null?"/api/v1/media/"+p.CoverId+(db.MediaAssets.Any(m=>m.Id==p.CoverId&&m.Kind==BuzzUp.Domain.Media.MediaKind.Gif)?"?animated=1":""):null,!db.AgreementReceipts.Any(a=>a.AccountId==p.Id&&a.Version==legal.Version&&a.ContentHash==legal.ContentHash),new ProfileDetails(p.Gender,p.Pronouns,p.Country,p.City,p.Website,p.SecondaryPhone,p.PreferredLocale,p.Interests,p.ShowGender,p.ShowPronouns,p.ShowLocation,p.ShowWebsite,p.ShowInterests,p.CommercialConsent),p.Revision,p.UpdatedAt,u.LastLoginAt,u.EmailConfirmed,u.Status,u.Role,u.EmailNotifications,u.InAppNotifications)).SingleOrDefaultAsync(ct);
}
