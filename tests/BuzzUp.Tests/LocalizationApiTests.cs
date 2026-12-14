using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using BuzzUp.Application;
using BuzzUp.Domain.Common;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
namespace BuzzUp.Tests;
public sealed partial class ApiTests
{
    [Theory]
    [InlineData("es","Confirmar mi cuenta")][InlineData("en","Confirm my account")]
    [InlineData("pt","Confirmar minha conta")][InlineData("fr","Confirmer mon compte")]
    [InlineData("de","Mein Konto bestätigen")][InlineData("ru","Подтвердить аккаунт")]
    [InlineData("zh","确认我的账户")][InlineData("ja","アカウントを確認")]
    public async Task Selected_locale_reaches_confirmation_recovery_and_legal_receipt(string locale,string action)
    {
        var registered=await Register(client,confirm:false,locale:locale);
        using var confirm=JsonDocument.Parse(await File.ReadAllTextAsync(Path.Combine(mail,registered.Account.Id+".json")));
        var letter=confirm.RootElement;Assert.Equal(locale,letter.GetProperty("locale").GetString());
        var html=letter.GetProperty("htmlBody").GetString()!;var plain=letter.GetProperty("textBody").GetString()!;
        Assert.Contains("lang=\""+locale+"\"",html);Assert.DoesNotContain(registered.Registration.Password,html);
        // Check translation markers in template text, excluding opaque random URL tokens.
        var confirmationUrl=letter.GetProperty("verificationUrl").GetString()!;
        Assert.DoesNotContain("ZXQ",html.Replace(System.Net.WebUtility.HtmlEncode(confirmationUrl), "").Replace(confirmationUrl, ""));
        Assert.False(string.IsNullOrWhiteSpace(plain));
        // The translated action is read from the public catalog; the transport must render that exact selected-language resource.
        using var stream=typeof(BuzzUpDbContext).Assembly.GetManifestResourceStream("BuzzUp.Email.Catalog.json")!;using var catalog=JsonDocument.Parse(stream);var expected=catalog.RootElement.GetProperty(locale);
        Assert.Contains(expected.GetProperty("confirm").GetProperty("action").GetString()!,html);Assert.Equal(expected.GetProperty("confirm").GetProperty("subject").GetString(),letter.GetProperty("subject").GetString());
        Assert.Contains(action,html);
        var query=QueryHelpers.ParseQuery(new Uri(letter.GetProperty("verificationUrl").GetString()!).Query);Assert.Equal(locale,query["lang"]);
        Assert.Equal(HttpStatusCode.NoContent,(await Write(client,HttpMethod.Post,"/auth/confirm-email",new ConfirmEmailRequest(registered.Account.Id,query["code"]!))).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent,(await Write(client,HttpMethod.Post,"/auth/login",new LoginRequest(registered.Registration.Email,registered.Registration.Password))).StatusCode);
        var agreements=(await client.GetFromJsonAsync<IReadOnlyList<AgreementView>>("/api/v1/me/agreements"))!;Assert.Equal(locale,Assert.Single(agreements).Locale);
        Assert.Equal(HttpStatusCode.Accepted,(await Write(client,HttpMethod.Post,"/auth/recover-password",new {email=registered.Registration.Email,locale})).StatusCode);
        using var recovery=JsonDocument.Parse(await File.ReadAllTextAsync(Path.Combine(mail,registered.Account.Id+".password-reset.json")));var reset=recovery.RootElement;
        Assert.Equal(locale,reset.GetProperty("locale").GetString());Assert.Contains("lang=\""+locale+"\"",reset.GetProperty("htmlBody").GetString());Assert.Equal(expected.GetProperty("reset").GetProperty("subject").GetString(),reset.GetProperty("subject").GetString());
        Assert.Equal(locale,QueryHelpers.ParseQuery(new Uri(reset.GetProperty("verificationUrl").GetString()!).Query)["lang"]);
    }
    [Fact] public async Task Resend_uses_the_current_selected_locale_instead_of_the_registration_locale()
    {
        var registered=await Register(client,confirm:false,locale:"es");await using(var scope=factory.Services.CreateAsyncScope()){var db=scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>();await db.Outbox.Where(x=>x.SubjectId==registered.Account.Id).ExecuteUpdateAsync(p=>p.SetProperty(x=>x.CreatedAt,DateTimeOffset.UtcNow.AddMinutes(-2)));}
        Assert.Equal(HttpStatusCode.Accepted,(await Write(client,HttpMethod.Post,"/auth/resend-confirmation",new {email=registered.Registration.Email,locale="ja"})).StatusCode);
        using var mailBody=JsonDocument.Parse(await File.ReadAllTextAsync(Path.Combine(mail,registered.Account.Id+".json")));Assert.Equal("ja",mailBody.RootElement.GetProperty("locale").GetString());Assert.Contains("lang=\"ja\"",mailBody.RootElement.GetProperty("htmlBody").GetString());
    }
    [Fact] public async Task Every_legal_document_has_all_eight_locales_without_unresolved_translation_markers()
    {
        var policy=factory.Services.GetRequiredService<ILegalPolicy>();using var catalog=JsonDocument.Parse(policy.CatalogJson);Assert.Equal(18,catalog.RootElement.GetProperty("documents").GetArrayLength());
        foreach(var doc in catalog.RootElement.GetProperty("documents").EnumerateArray())foreach(var locale in new[]{"es","en","pt","fr","de","ru","zh","ja"}){
            Assert.True(SupportedLocales.Contains(locale));Assert.False(string.IsNullOrWhiteSpace(doc.GetProperty("title").GetProperty(locale).GetString()));
            foreach(var section in doc.GetProperty("sections").EnumerateArray())foreach(var field in new[]{"heading","text"}){var text=section.GetProperty(field).GetProperty(locale).GetString()!;Assert.False(string.IsNullOrWhiteSpace(text));Assert.DoesNotContain("ZXQ",text);}
        }
    }
}
