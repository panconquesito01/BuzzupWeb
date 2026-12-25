using BuzzUp.Application;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
namespace BuzzUp.Infrastructure.Email;

/// <summary>Protects recipients from repeated messages and keeps the provider's daily quota from running out.</summary>
public sealed class MailQuota(BuzzUpDbContext db, IConfiguration config, IClock clock)
{
    public const int PerRecipientHour = 3;
    private int Daily => config.GetValue("Email:DailyLimit", 250);
    private IQueryable<OutboxEntry> Mail => db.Outbox.Where(e => e.Type.StartsWith("identity."));

    public async Task<bool> AllowsAsync(Guid recipient, CancellationToken ct)
    {
        var since = clock.UtcNow.AddHours(-1);
        return await Mail.CountAsync(e => e.SubjectId == recipient && e.CreatedAt > since, ct) < PerRecipientHour;
    }
    /// <summary>New accounts stop at 80 % so that recovery still works for existing members.</summary>
    public async Task<bool> AllowsRegistrationAsync(CancellationToken ct)
    {
        var since = clock.UtcNow.AddDays(-1);
        return await Mail.CountAsync(e => e.CreatedAt > since, ct) < Daily * 8 / 10;
    }
    public async Task<bool> CanSendAsync(CancellationToken ct)
    {
        var since = clock.UtcNow.AddDays(-1);
        return await Mail.CountAsync(e => e.CompletedAt > since, ct) < Daily;
    }
}
