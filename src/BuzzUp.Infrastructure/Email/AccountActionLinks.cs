using System.Text;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Configuration;

namespace BuzzUp.Infrastructure.Email;

internal static class AccountActionLinks
{
    public static string Create(IConfiguration config, string path, Guid accountId, string token,string locale="es")
    {
        var origin = config["Web:Origin"] ?? "http://localhost:3000";
        if (!Uri.TryCreate(origin, UriKind.Absolute, out var uri) || uri.Scheme is not ("http" or "https"))
            throw new InvalidOperationException("Web:Origin must be an absolute HTTP(S) URL.");
        return QueryHelpers.AddQueryString(origin.TrimEnd('/') + path,
            new Dictionary<string, string?> { ["lang"] = BuzzUp.Domain.Common.SupportedLocales.Normalize(locale), ["accountId"] = accountId.ToString(), ["code"] = WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes(token)) });
    }
}
