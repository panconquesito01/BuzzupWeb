using System.Net.Mail;
using BuzzUp.Application;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace BuzzUp.Infrastructure.Email;

public static class ConfirmationEmailServices
{
    public static IServiceCollection AddConfirmationEmail(this IServiceCollection services, IConfiguration config)
    {
        services.AddOptions<EmailOptions>().Bind(config.GetSection("Email"))
            .Validate(o => o.Provider is "Local" or "Smtp", "Email:Provider must be Local or Smtp.")
            .Validate(o => o.Provider != "Smtp" ||
                (!string.IsNullOrWhiteSpace(o.Smtp.Host) && o.Smtp.Port is > 0 and <= 65535 &&
                 !string.IsNullOrWhiteSpace(o.Smtp.Username) && !string.IsNullOrWhiteSpace(o.Smtp.Password) &&
                 MailAddress.TryCreate(o.Smtp.FromAddress, out _)), "SMTP host, port, username, password and sender are required.")
            .ValidateOnStart();
        services.AddScoped<IVerificationEmailSender>(sp => sp.GetRequiredService<IOptions<EmailOptions>>().Value.Provider == "Smtp"
            ? ActivatorUtilities.CreateInstance<SmtpVerificationEmailSender>(sp)
            : ActivatorUtilities.CreateInstance<LocalVerificationEmailSender>(sp));
        services.AddScoped<VerificationEmailDispatcher>();
        services.AddScoped<VerificationEmailQueue>();
        return services;
    }
}
