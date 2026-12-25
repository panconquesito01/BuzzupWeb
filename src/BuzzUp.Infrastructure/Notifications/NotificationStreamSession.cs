using BuzzUp.Application;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
namespace BuzzUp.Infrastructure.Notifications;
public sealed class NotificationStreamSession(BuzzUpDbContext db,BuzzUp.Infrastructure.Identity.AccountSessions sessions):INotificationStreamSession
{
    public async Task<bool> IsValidAsync(Guid accountId,string? securityStamp,Guid? sessionId,CancellationToken ct)=>
        !string.IsNullOrEmpty(securityStamp)&&await sessions.IsActiveAsync(sessionId,accountId,ct)&&await db.Users.AsNoTracking().AnyAsync(u=>u.Id==accountId&&u.Status==AccountStatus.Active&&u.SecurityStamp==securityStamp,ct);
}
