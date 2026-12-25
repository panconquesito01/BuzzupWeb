using System.Net;
using System.Security.Cryptography;
using System.Text;
namespace BuzzUp.Api.Hosting;

/// <summary>
/// The web site forwards requests, so the connection shows its address, not the visitor's.
/// The visitor's address is accepted only with the secret shared by both sites; anyone else can send the header but not the key.
/// </summary>
internal static class ClientAddress
{
    public const string AddressHeader = "X-BuzzUp-Client-IP", KeyHeader = "X-BuzzUp-Proxy-Key";
    private static readonly object Direct = new();

    public static IApplicationBuilder UseClientAddress(this IApplicationBuilder app, IConfiguration config, bool local)
    {
        var key = config["Security:ProxyKey"];
        if (!string.IsNullOrEmpty(key) && key.Length < 32) throw new InvalidOperationException("Security:ProxyKey must have at least 32 characters.");
        var expected = string.IsNullOrEmpty(key) ? null : SHA256.HashData(Encoding.UTF8.GetBytes(key));
        return app.Use(async (context, next) =>
        {
            var headers = context.Request.Headers;
            var provided = headers[KeyHeader].ToString(); var address = headers[AddressHeader].ToString();
            headers.Remove(KeyHeader); headers.Remove(AddressHeader);
            var trusted = expected is not null && CryptographicOperations.FixedTimeEquals(expected, SHA256.HashData(Encoding.UTF8.GetBytes(provided)));
            if (trusted && IPAddress.TryParse(address, out var ip)) context.Connection.RemoteIpAddress = ip;
            // Without the key configured, every visitor of the web site seems to come from one address.
            if (local || (expected is not null && (!trusted || address.Length > 0))) context.Items[Direct] = true;
            await next();
        });
    }
    /// <summary>False when many visitors may share the visible address.</summary>
    public static bool Identifies(HttpContext context) => context.Items.ContainsKey(Direct);
    public static string Key(HttpContext context)
    {
        var ip = context.Connection.RemoteIpAddress;
        if (ip is null) return "local";
        if (ip.IsIPv4MappedToIPv6) ip = ip.MapToIPv4();
        // One home connection usually owns a whole IPv6 /64.
        return ip.AddressFamily == System.Net.Sockets.AddressFamily.InterNetworkV6 ? Convert.ToHexString(ip.GetAddressBytes().AsSpan(0, 8)) : ip.ToString();
    }
}
