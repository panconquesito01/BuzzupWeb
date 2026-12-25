using System.Text;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Configuration;

namespace BuzzUp.Infrastructure.Email;

internal static class AccountActionLinks
{
    public static string Create(IConfiguration config, string path, Guid accountId, string token,string locale="es")
    {
        // The fragment never reaches a web server, so the code cannot end up in its logs.
        return Page(config, path, locale) + $"#accountId={accountId}&code={WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes(token))}";
    }
    public static string Page(IConfiguration config, string path, string locale)
    {
        var origin = config["Web:Origin"] ?? "http://localhost:3000";
        if (!Uri.TryCreate(origin, UriKind.Absolute, out var uri) || uri.Scheme is not ("http" or "https"))
            throw new InvalidOperationException("Web:Origin must be an absolute HTTP(S) URL.");
        return $"{origin.TrimEnd('/')}{path}?lang={BuzzUp.Domain.Common.SupportedLocales.Normalize(locale)}";
    }
}
