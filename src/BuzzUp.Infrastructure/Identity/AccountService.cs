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

public sealed class AccountService(UserManager<Account> users, AccountSignInManager signIn,
    BuzzUpDbContext db, VerificationEmailQueue queue, IOptions<EmailOptions> emailOptions,
    VerificationEmailDispatcher dispatcher, IClock clock,ILegalPolicy legal,
    MailQuota mail, SignInProtection protection, AccountSessions sessions, ILogger<AccountService> logger) : IAccounts
{
    public async Task<AuthOutcome> CreateAsync(MemberProfile profile, string email, string password, CancellationToken ct, string locale = "es",RegistrationAgreements? agreements=null)
    {
        legal.Validate(agreements);
        if (!await mail.AllowsRegistrationAsync(ct)) throw new BuzzUp.Domain.Common.RuleViolation("registration_paused");
        var held = await db.UsernameHolds.AnyAsync(h => h.Username == profile.Username && h.ExpiresAt > clock.UtcNow, ct);
        if (held || await users.FindByNameAsync(profile.Username) is not null) return new(false, "username_unavailable");
        if (await users.FindByEmailAsync(email) is { } existing) return await AlreadyRegisteredAsync(existing, profile.Username, password, locale, ct);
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
                    if (codes.Contains("DuplicateEmail")) return new(true);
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
                // A concurrent request took the email: answer as usual, without revealing it.
                return pg.ConstraintName?.Contains("UserName", StringComparison.OrdinalIgnoreCase) == true ? new(false, "username_unavailable") : new(true);
            }
        }
        if (emailOptions.Value.Provider == "Local") await dispatcher.DispatchNextAsync(ct, eventId);
        return new(true, AccountId: profile.Id);
    }
    /// <summary>Same answer and similar work as a new registration; only the owner of the inbox learns that the account exists.</summary>
    private async Task<AuthOutcome> AlreadyRegisteredAsync(Account existing, string username, string password, string locale, CancellationToken ct)
    {
        users.PasswordHasher.HashPassword(existing, password);
        await db.UsernameHolds.Where(h => h.Username == username || h.ExpiresAt <= clock.UtcNow).ExecuteDeleteAsync(ct);
        db.UsernameHolds.Add(new(username, clock.UtcNow.AddDays(7)));
        Guid? eventId = null;
        if (existing.Status == AccountStatus.Active && await mail.AllowsAsync(existing.Id, ct))
            eventId = existing.EmailConfirmed ? queue.EnqueueRegistrationAttempt(existing, locale) : await queue.EnqueueAsync(existing, locale, ct);
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException e) when (e.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation }) { return new(false, "username_unavailable"); }
        if (eventId is Guid id && emailOptions.Value.Provider == "Local") await dispatcher.DispatchNextAsync(ct, id);
        return new(true);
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
            if (await db.Outbox.AnyAsync(e => e.SubjectId == user.Id && e.Type == VerificationEmailDispatcher.EventType && e.CreatedAt > since, ct)
                || !await mail.AllowsAsync(user.Id, ct)) return;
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
        if (user.EmailConfirmed || user.Status != AccountStatus.Active || !await users.VerifyUserTokenAsync(user, users.Options.Tokens.EmailConfirmationTokenProvider,
            UserManager<Account>.ConfirmEmailTokenPurpose, token)) return new(false, "confirmation_invalid");
        // Whoever registered may not own this inbox. The owner must know the password or replace it.
        if (r.Password is null || r.Password.Length is < 15 or > 128) return new(false, "confirmation_password");
        if (!r.ReplacePassword)
        {
            if (protection.ProofBlocked(user.Id)) return new(false, "login_throttled");
            if (!await users.CheckPasswordAsync(user, r.Password)) { protection.ProofFailed(user.Id); return new(false, "confirmation_password"); }
        }
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        if (!(await users.ConfirmEmailAsync(user, token)).Succeeded) return new(false, "confirmation_invalid");
        if (r.ReplacePassword && !((await users.RemovePasswordAsync(user)).Succeeded && (await users.AddPasswordAsync(user, r.Password)).Succeeded))
            return new(false, "password_length");
        await transaction.CommitAsync(ct);
        return new(true);
    }
    private static readonly Lazy<string> AbsentAccountHash = new(() => new PasswordHasher<Account>().HashPassword(new(), Guid.NewGuid().ToString()));
    public async Task<AuthOutcome> LoginAsync(LoginRequest r, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(r.Email) || string.IsNullOrEmpty(r.Password) || r.Password.Length > 128 || r.Email.Length > 254) return new(false, "login_invalid");
        var email = r.Email.Trim();
        var user = await users.FindByEmailAsync(email);
        if (protection.PasswordBlocked(email, user?.Id)) return new(false, "login_throttled");
        if (user is null)
        {
            // Verify against a fixed hash so that a missing account takes the same time.
            users.PasswordHasher.VerifyHashedPassword(new Account(), AbsentAccountHash.Value, r.Password);
            protection.PasswordFailed(email, null); return new(false, "login_invalid");
        }
        if (await users.IsLockedOutAsync(user) && !protection.KnownDevice(user.Id)) return new(false, "login_throttled");
        if (user.PasswordHash is null || !await users.CheckPasswordAsync(user, r.Password))
        {
            protection.PasswordFailed(email, user.Id);
            await db.Users.Where(u => u.Id == user.Id).ExecuteUpdateAsync(s => s.SetProperty(u => u.AccessFailedCount, u => u.AccessFailedCount + 1)
                .SetProperty(u => u.LockoutEnd, u => (u.AccessFailedCount + 1) % 100 == 0 ? clock.UtcNow.AddMinutes(15) : u.LockoutEnd), ct);
            return new(false, "login_invalid");
        }
        // From here the caller knows the password, so a precise reason reveals nothing new.
        if (!user.EmailConfirmed) return new(false, "email_confirmation_required");
        if (user.Status == AccountStatus.DeletionPending && r.CancelDeletion) { user.Status = AccountStatus.Active; user.DeletionRequestedAt = null; }
        if (user.Status != AccountStatus.Active) return new(false, user.Status == AccountStatus.DeletionPending ? "account_deletion_pending" : "account_suspended");
        user.LockoutEnd = null; user.AccessFailedCount = 0; user.UpdatedAt = clock.UtcNow;
        if (!(await users.UpdateAsync(user)).Succeeded) return new(false, "service_unavailable");
        protection.PasswordAccepted(email, user.Id);
        var result = await signIn.ContinueAfterPasswordAsync(user, r.Remember);
        if (result.Succeeded)
        {
            protection.RememberDevice(user.Id);
            await db.Users.Where(u => u.Id == user.Id).ExecuteUpdateAsync(s => s.SetProperty(u => u.LastLoginAt, clock.UtcNow), ct);
        }
        return new(result.Succeeded, result.RequiresTwoFactor ? "two_factor_required" : result.Succeeded ? null : "login_invalid");
    }
    public async Task LogoutAsync()
    {
        if (await AccountSessions.CurrentAsync(signIn.Context) is Guid id) await sessions.EndAsync(id, CancellationToken.None);
        await signIn.SignOutAsync();
    }
    public Task<MyAccount?> GetMeAsync(Guid id, CancellationToken ct) =>
        (from p in db.Profiles.AsNoTracking() join u in db.Users on p.Id equals u.Id where p.Id == id
         select new MyAccount(p.Id, p.Username, p.FirstName, p.LastName, p.BirthDate, u.Email!, p.Bio, p.ShowRealName,p.AvatarId!=null?"/api/v1/media/"+p.AvatarId+(db.MediaAssets.Any(m=>m.Id==p.AvatarId&&m.Kind==BuzzUp.Domain.Media.MediaKind.Gif)?"?animated=1":""):null,p.CoverId!=null?"/api/v1/media/"+p.CoverId+(db.MediaAssets.Any(m=>m.Id==p.CoverId&&m.Kind==BuzzUp.Domain.Media.MediaKind.Gif)?"?animated=1":""):null,!db.AgreementReceipts.Any(a=>a.AccountId==p.Id&&a.Version==legal.Version&&a.ContentHash==legal.ContentHash),new ProfileDetails(p.Gender,p.Pronouns,p.Country,p.City,p.Website,p.SecondaryPhone,p.PreferredLocale,p.Interests,p.ShowGender,p.ShowPronouns,p.ShowLocation,p.ShowWebsite,p.ShowInterests,p.CommercialConsent),p.Revision,p.UpdatedAt,u.LastLoginAt,u.EmailConfirmed,u.Status,u.Role,u.EmailNotifications,u.InAppNotifications)).SingleOrDefaultAsync(ct);
}
