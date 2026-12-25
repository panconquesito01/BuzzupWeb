using System.Security.Cryptography;
using System.Text;
using BuzzUp.Application;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Caching.Memory;
namespace BuzzUp.Infrastructure.Identity;

/// <summary>Counts recent failures in memory. Identity's stored counter remains as the limit that survives restarts.</summary>
public sealed class FailureThrottle(IClock clock) : IDisposable
{
    private sealed class Counter { public int Count; public DateTimeOffset Until; }
    private readonly MemoryCache cache = new(new MemoryCacheOptions { SizeLimit = 100_000 });
    public bool Blocked(string key, int limit) => cache.TryGetValue(key, out Counter? c) && c!.Until > clock.UtcNow && Volatile.Read(ref c.Count) >= limit;
    public void Fail(string key, TimeSpan window)
    {
        var counter = cache.GetOrCreate(key, e => { e.Size = 1; e.AbsoluteExpirationRelativeToNow = window; return new Counter { Until = clock.UtcNow + window }; });
        Interlocked.Increment(ref counter!.Count);
    }
    public void Clear(string key) => cache.Remove(key);
    public void Dispose() => cache.Dispose();
}

/// <summary>
/// Limits password guessing without letting a stranger lock the owner out: failures count per account and origin,
/// and a browser that already signed in to the account has its own counter.
/// </summary>
public sealed class SignInProtection(FailureThrottle throttle, IDataProtectionProvider protection, IHttpContextAccessor accessor)
{
    private const string Cookie = "buzzup.device";
    private static readonly TimeSpan Window = TimeSpan.FromMinutes(15);
    private readonly IDataProtector protector = protection.CreateProtector("BuzzUp.KnownDevice.v1");

    public bool KnownDevice(Guid account)
    {
        var value = accessor.HttpContext?.Request.Cookies[Cookie];
        if (string.IsNullOrEmpty(value) || value.Length > 1024) return false;
        try { return protector.Unprotect(value) == account.ToString("N"); }
        catch (CryptographicException) { return false; }
    }
    public void RememberDevice(Guid account)
    {
        var context = accessor.HttpContext!;
        context.Response.Cookies.Append(Cookie, protector.Protect(account.ToString("N")), new CookieOptions {
            HttpOnly = true, IsEssential = true, SameSite = SameSiteMode.Strict, Secure = context.Request.IsHttps, MaxAge = TimeSpan.FromDays(180), Path = "/" });
    }
    private string PasswordKey(string email, Guid? account)
    {
        var context = accessor.HttpContext;
        var origin = account is Guid id && KnownDevice(id) ? "device:" + context!.Request.Cookies[Cookie] : "ip:" + context?.Connection.RemoteIpAddress;
        return "password:" + Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(email.ToUpperInvariant() + "|" + origin)));
    }
    public bool PasswordBlocked(string email, Guid? account) => throttle.Blocked(PasswordKey(email, account), 10);
    public void PasswordFailed(string email, Guid? account) => throttle.Fail(PasswordKey(email, account), Window);
    public void PasswordAccepted(string email, Guid account) => throttle.Clear(PasswordKey(email, account));

    // Short codes need a strict limit. Reaching this step already required the password or an open session.
    public bool CodeBlocked(Guid account) => throttle.Blocked("code:" + account, 5);
    public void CodeFailed(Guid account) => throttle.Fail("code:" + account, Window);
    public bool ProofBlocked(Guid account) => throttle.Blocked("proof:" + account, 5);
    public void ProofFailed(Guid account) => throttle.Fail("proof:" + account, Window);
}
