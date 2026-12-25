using System.Text.Json;
using BuzzUp.Application;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace BuzzUp.Infrastructure.Email;

public sealed class VerificationEmailDispatcher(BuzzUpDbContext db, IVerificationEmailSender sender, IClock clock, MailQuota quota,
    ILogger<VerificationEmailDispatcher> logger)
{
    public const string EventType = "identity.email-confirmation.v1";
    public const string PasswordResetEventType = "identity.password-reset.v1";
    public const string RegistrationAttemptEventType = "identity.registration-attempt.v1";
    private static readonly string[] Types = [EventType, PasswordResetEventType, RegistrationAttemptEventType];
    public async Task<bool> DispatchNextAsync(CancellationToken ct, Guid? onlyId = null)
    {
        var expired = clock.UtcNow.AddHours(-24);
        var resetExpired = clock.UtcNow.AddHours(-1);
        await db.Outbox.Where(e => e.CompletedAt == null && (((e.Type == EventType || e.Type == RegistrationAttemptEventType) && e.CreatedAt <= expired) || (e.Type == PasswordResetEventType && e.CreatedAt <= resetExpired)))
            .ExecuteUpdateAsync(s => s.SetProperty(e => e.Payload, "").SetProperty(e => e.CompletedAt, (DateTimeOffset?)clock.UtcNow), ct);
        if (!await quota.CanSendAsync(ct)) { logger.LogWarning("Daily email limit reached. Pending messages wait until sending is available again."); return false; }
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        // PostgreSQL row locks prevent two dispatchers from sending the same pending entry concurrently.
        var rows = onlyId.HasValue
            ? db.Outbox.FromSqlInterpolated($"""SELECT * FROM "Outbox" WHERE "Id" = {onlyId.Value} AND "Type" = ANY({Types}) AND "CompletedAt" IS NULL AND "Attempts" < 6 AND "AvailableAt" <= CURRENT_TIMESTAMP FOR UPDATE SKIP LOCKED""")
            : db.Outbox.FromSqlInterpolated($"""SELECT * FROM "Outbox" WHERE "Type" = ANY({Types}) AND "CompletedAt" IS NULL AND "Attempts" < 6 AND "AvailableAt" <= CURRENT_TIMESTAMP ORDER BY "CreatedAt" LIMIT 1 FOR UPDATE SKIP LOCKED""");
        var entry = (await rows.ToListAsync(ct)).FirstOrDefault();
        if (entry is null) return false;
        entry.Attempts++;
        try
        {
            var message = JsonSerializer.Deserialize<VerificationEmail>(entry.Payload)
                ?? throw new InvalidOperationException("Invalid verification event.");
            var user = await db.Users.AsNoTracking().SingleOrDefaultAsync(u => u.Id == message.AccountId, ct);
            if (user is not null && user.Status == AccountStatus.Active && (message.Action == AccountEmailAction.ConfirmEmail ? !user.EmailConfirmed : user.EmailConfirmed)
                && entry.CreatedAt > clock.UtcNow.AddHours(message.Action == AccountEmailAction.ResetPassword ? -1 : -24))
                await sender.SendAsync(message, ct);
            entry.CompletedAt = clock.UtcNow;
            entry.Payload = ""; // Remove recipient and confirmation token after completion/expiry.
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested) { throw; }
        catch (Exception e)
        {
            entry.AvailableAt = clock.UtcNow.AddSeconds(Math.Min(1800, 30 * Math.Pow(2, entry.Attempts - 1)));
            // SMTP exception messages can contain recipient addresses. Log only safe metadata.
            logger.LogWarning("Confirmation email pending. Event {EventId}, attempt {Attempt}/6, failure {FailureType}, reason {FailureReason}.", entry.Id, entry.Attempts, e.GetType().Name, e is EmailDeliveryException failure ? failure.Reason.ToString() : "Unclassified");
        }
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return true;
    }
}
