using BuzzUp.Application;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
namespace BuzzUp.Infrastructure.Notifications;
public sealed class NotificationStreamSession(BuzzUpDbContext db):INotificationStreamSession
{
    public Task<bool> IsValidAsync(Guid accountId,string? securityStamp,CancellationToken ct)=>
        string.IsNullOrEmpty(securityStamp)?Task.FromResult(false):db.Users.AsNoTracking().AnyAsync(u=>u.Id==accountId&&u.Status=="active"&&u.SecurityStamp==securityStamp,ct);
}
