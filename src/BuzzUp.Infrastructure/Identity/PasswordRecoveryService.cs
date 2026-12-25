using System.Text;
using System.Text.Json;
using BuzzUp.Application;
using BuzzUp.Domain.Common;
using BuzzUp.Infrastructure.Email;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Options;

namespace BuzzUp.Infrastructure.Identity;

public sealed class PasswordRecoveryService(UserManager<Account> users, BuzzUpDbContext db,
    IConfiguration config, IClock clock, IOptions<EmailOptions> email, VerificationEmailDispatcher dispatcher, MailQuota mail, AccountSessions sessions, SignInProtection protection) : IPasswordRecovery
{
    public async Task RequestAsync(RecoverPasswordRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Email) || request.Email.Length > 254) return;
        var candidate = await users.FindByEmailAsync(request.Email.Trim());
        if (candidate is null || !candidate.EmailConfirmed || candidate.Status != AccountStatus.Active) return;
        Guid eventId;
        await using (var transaction = await db.Database.BeginTransactionAsync(ct))
        {
            var user = (await db.Users.FromSqlInterpolated($"""SELECT * FROM "AspNetUsers" WHERE "Id" = {candidate.Id} FOR UPDATE""").AsNoTracking().ToListAsync(ct)).Single();
            if (!user.EmailConfirmed) return;
            var since = clock.UtcNow.AddMinutes(-1);
            if (await db.Outbox.AnyAsync(e => e.SubjectId == user.Id && e.Type == VerificationEmailDispatcher.PasswordResetEventType && e.CreatedAt > since, ct)
                || !await mail.AllowsAsync(user.Id, ct)) return;
            var token = await users.GeneratePasswordResetTokenAsync(user);
            var url = AccountActionLinks.Create(config, "/reset-password", user.Id, token,request.Locale);
            var entry = new OutboxEntry { Type = VerificationEmailDispatcher.PasswordResetEventType, SubjectId = user.Id,
                CreatedAt = clock.UtcNow, AvailableAt = clock.UtcNow,
                Payload = JsonSerializer.Serialize(new VerificationEmail(user.Id, user.Email!, url, SupportedLocales.Normalize(request.Locale), AccountEmailAction.ResetPassword)) };
            eventId = entry.Id; db.Outbox.Add(entry); await db.SaveChangesAsync(ct); await transaction.CommitAsync(ct);
        }
        if (email.Value.Provider == "Local") await dispatcher.DispatchNextAsync(ct, eventId);
    }
    public async Task<AuthOutcome> ResetAsync(ResetPasswordRequest request, CancellationToken ct)
    {
        if (request.Password is null || request.Password.Length is < 15 or > 128) throw new RuleViolation("password_length");
        if (string.IsNullOrWhiteSpace(request.Code) || request.Code.Length > 4096) return new(false, "reset_invalid");
        string token;
        try { token = Encoding.UTF8.GetString(WebEncoders.Base64UrlDecode(request.Code)); }
        catch (FormatException) { return new(false, "reset_invalid"); }
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var user = (await db.Users.FromSqlInterpolated($"""SELECT * FROM "AspNetUsers" WHERE "Id" = {request.AccountId} FOR UPDATE""").ToListAsync(ct)).SingleOrDefault();
        if (user is null || !user.EmailConfirmed || user.Status != AccountStatus.Active) return new(false, "reset_invalid");
        var result = await users.ResetPasswordAsync(user, token, request.Password);
        if (!result.Succeeded) return new(false, "reset_invalid");
        await users.SetLockoutEndDateAsync(user, null);
        await users.ResetAccessFailedCountAsync(user);
        await sessions.EndAllAsync(user.Id, null, ct);
        await transaction.CommitAsync(ct);
        protection.PasswordAccepted(user.Email!, user.Id);
        return new(true);
    }
}
