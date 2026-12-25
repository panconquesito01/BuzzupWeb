using System.Text.Json;
using BuzzUp.Application;
using BuzzUp.Domain.Common;
namespace BuzzUp.Infrastructure.Email;
internal sealed record EmailContent(string Subject,string Preheader,string Title,string Intro,string Action,string Expiry,string Notice,string Fallback,string Footer,string AccountLabel,string Tagline)
{
    private static readonly IReadOnlyDictionary<string,Dictionary<string,EmailContent>> Catalog=Load();
    private static IReadOnlyDictionary<string,Dictionary<string,EmailContent>> Load()
    {
        using var stream=typeof(EmailContent).Assembly.GetManifestResourceStream("BuzzUp.Email.Catalog.json")??throw new InvalidOperationException("Email catalog missing.");
        var catalog=JsonSerializer.Deserialize<Dictionary<string,Dictionary<string,EmailContent>>>(stream,new JsonSerializerOptions{PropertyNameCaseInsensitive=true})??throw new InvalidOperationException("Email catalog invalid.");
        foreach(var locale in new[]{"es","en","pt","fr","de","ru","zh","ja"})
            foreach(var action in new[]{"confirm","reset","attempt"})
                if(!catalog.TryGetValue(locale,out var actions)||!actions.TryGetValue(action,out var content)||typeof(EmailContent).GetProperties().Where(p=>p.PropertyType==typeof(string)).Any(p=>string.IsNullOrWhiteSpace((string?)p.GetValue(content))))throw new InvalidOperationException("Email catalog incomplete.");
        return catalog;
    }
    public static EmailContent For(VerificationEmail message)=>Catalog[SupportedLocales.Normalize(message.Locale)][message.Action switch{AccountEmailAction.ResetPassword=>"reset",AccountEmailAction.RegistrationAttempt=>"attempt",_=>"confirm"}];
}
