using System.Text.Json;
using BuzzUp.Application;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;

namespace BuzzUp.Infrastructure.Email;

public sealed class LocalVerificationEmailSender(IConfiguration config, IHostEnvironment environment) : IVerificationEmailSender
{
    public async Task SendAsync(VerificationEmail message, CancellationToken ct)
    {
        if (!environment.IsDevelopment() && !environment.IsEnvironment("Testing")
            && !(environment.IsEnvironment("Evaluation") && config.GetValue<bool>("Hosting:EvaluationOnly")))
            throw new InvalidOperationException("Local email is available only in Development, Testing or restricted Evaluation.");
        var folder = Path.GetFullPath(config["Email:LocalOutbox"] ?? config["Development:MailOutbox"] ?? "../../.data/mail");
        Directory.CreateDirectory(folder);
        using var preview=VerificationEmailTemplate.Create(message,new SmtpOptions{FromAddress="no-reply@buzzup.invalid",FromName="BuzzUp"});
        await File.WriteAllTextAsync(Path.Combine(folder, $"{message.AccountId}{message.Action switch { AccountEmailAction.ResetPassword => ".password-reset", AccountEmailAction.RegistrationAttempt => ".registration-attempt", _ => "" }}.json"),
            JsonSerializer.Serialize(new { to = message.To, subject = EmailContent.For(message).Subject, verificationUrl = message.VerificationUrl,locale=BuzzUp.Domain.Common.SupportedLocales.Normalize(message.Locale),htmlBody=preview.HtmlBody,textBody=preview.TextBody }), ct);
    }
}
