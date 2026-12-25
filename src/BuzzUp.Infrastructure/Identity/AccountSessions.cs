using System.Security.Claims;
using BuzzUp.Application;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
namespace BuzzUp.Infrastructure.Identity;

/// <summary>Ties each session cookie to a server record, so signing out also disables copies of the cookie.</summary>
public sealed class AccountSessions(BuzzUpDbContext db, IClock clock)
{
    public static readonly TimeSpan MaximumAge = TimeSpan.FromDays(30);
    private const string Key = "buzzup.sid";

    public static Guid? IdOf(AuthenticationProperties? properties) =>
        properties?.Items.TryGetValue(Key, out var value) == true && Guid.TryParse(value, out var id) ? id : null;
    public static async Task<Guid?> CurrentAsync(HttpContext context) => IdOf((await context.AuthenticateAsync(IdentityConstants.ApplicationScheme)).Properties);

    public Task<bool> IsActiveAsync(Guid? id, Guid account, CancellationToken ct)
    {
        var oldest = clock.UtcNow - MaximumAge;
        return id is null ? Task.FromResult(false) : db.Sessions.AnyAsync(s => s.Id == id && s.AccountId == account && s.CreatedAt > oldest, ct);
    }
    private async Task StartAsync(AuthenticationProperties properties, Guid account, CancellationToken ct)
    {
        if (IdOf(properties) is not null) return; // Refreshing a session keeps its identity and its original age.
        var id = Guid.NewGuid(); var now = clock.UtcNow;
        await db.Database.ExecuteSqlInterpolatedAsync($"""INSERT INTO "AccountSessions" ("Id", "AccountId", "CreatedAt") VALUES ({id}, {account}, {now})""", ct);
        properties.Items[Key] = id.ToString();
    }
    public Task EndAsync(Guid id, CancellationToken ct) => db.Sessions.Where(s => s.Id == id).ExecuteDeleteAsync(ct);
    public Task<int> EndAllAsync(Guid account, Guid? except, CancellationToken ct) => db.Sessions.Where(s => s.AccountId == account && s.Id != except).ExecuteDeleteAsync(ct);

    public static void Attach(CookieAuthenticationOptions options)
    {
        static Guid Account(ClaimsPrincipal? principal) => Guid.TryParse(principal?.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : Guid.Empty;
        options.Events.OnSigningIn = c => c.HttpContext.RequestServices.GetRequiredService<AccountSessions>()
            .StartAsync(c.Properties, Account(c.Principal), c.HttpContext.RequestAborted);
        options.Events.OnValidatePrincipal = async c =>
        {
            await SecurityStampValidator.ValidatePrincipalAsync(c);
            if (c.Principal is null) return;
            if (!await c.HttpContext.RequestServices.GetRequiredService<AccountSessions>()
                .IsActiveAsync(IdOf(c.Properties), Account(c.Principal), c.HttpContext.RequestAborted)) c.RejectPrincipal();
        };
    }
}
