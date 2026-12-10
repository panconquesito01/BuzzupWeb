using System.Text.Json;
using BuzzUp.Application;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;

namespace BuzzUp.Infrastructure.Email;

public sealed class LocalVerificationEmailSender(IConfiguration config, IHostEnvironment environment) : IVerificationEmailSender
{
    public async Task SendAsync(VerificationEmail message, CancellationToken ct)
    {
        if (!environment.IsDevelopment() && !environment.IsEnvironment("Testing"))
            throw new InvalidOperationException("Local email is available only in Development or Testing.");
        var folder = Path.GetFullPath(config["Development:MailOutbox"] ?? "../../.data/mail");
        Directory.CreateDirectory(folder);
        await File.WriteAllTextAsync(Path.Combine(folder, $"{message.AccountId}{(message.Action == AccountEmailAction.ResetPassword ? ".password-reset" : "")}.json"),
            JsonSerializer.Serialize(new { to = message.To, subject = EmailContent.For(message).Subject, verificationUrl = message.VerificationUrl }), ct);
    }
}
