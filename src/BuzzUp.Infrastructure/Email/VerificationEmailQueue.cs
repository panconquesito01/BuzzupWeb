using System.Text.Json;
using BuzzUp.Application;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;

namespace BuzzUp.Infrastructure.Email;

// Adds an event to the caller's unit of work; never commits independently from account creation.
public sealed class VerificationEmailQueue(UserManager<Account> users, BuzzUpDbContext db, IConfiguration config, IClock clock)
{
    public async Task<Guid> EnqueueAsync(Account user, string locale, CancellationToken ct)
    {
        ct.ThrowIfCancellationRequested();
        var token = await users.GenerateEmailConfirmationTokenAsync(user);
        var url = AccountActionLinks.Create(config, "/confirm-email", user.Id, token,locale);
        var entry = new OutboxEntry { Type = VerificationEmailDispatcher.EventType, SubjectId = user.Id,
            CreatedAt = clock.UtcNow, AvailableAt = clock.UtcNow,
            Payload = JsonSerializer.Serialize(new VerificationEmail(user.Id, user.Email!, url, BuzzUp.Domain.Common.SupportedLocales.Normalize(locale))) };
        db.Outbox.Add(entry);
        return entry.Id;
    }
    public Guid EnqueueRegistrationAttempt(Account user, string locale)
    {
        var entry = new OutboxEntry { Type = VerificationEmailDispatcher.RegistrationAttemptEventType, SubjectId = user.Id,
            CreatedAt = clock.UtcNow, AvailableAt = clock.UtcNow,
            Payload = JsonSerializer.Serialize(new VerificationEmail(user.Id, user.Email!, AccountActionLinks.Page(config, "/sign-in", locale),
                BuzzUp.Domain.Common.SupportedLocales.Normalize(locale), AccountEmailAction.RegistrationAttempt)) };
        db.Outbox.Add(entry);
        return entry.Id;
    }
}
