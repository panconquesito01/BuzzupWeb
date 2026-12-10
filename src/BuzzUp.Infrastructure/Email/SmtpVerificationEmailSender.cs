using BuzzUp.Application;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Options;
using MimeKit;

namespace BuzzUp.Infrastructure.Email;

public sealed class SmtpVerificationEmailSender(IOptions<EmailOptions> options) : IVerificationEmailSender
{
    public async Task SendAsync(VerificationEmail message, CancellationToken ct)
    {
        var smtp = options.Value.Smtp;
        var mail = VerificationEmailTemplate.Create(message, smtp);
        using var client = new SmtpClient();
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromSeconds(15));
        try
        {
            // Require STARTTLS and system certificate validation; never log the SMTP conversation.
            await client.ConnectAsync(smtp.Host, smtp.Port, SecureSocketOptions.StartTls, timeout.Token);
            await client.AuthenticateAsync(smtp.Username, smtp.Password, timeout.Token);
            var result = await client.SendAsync(FormatOptions.Default, new SmtpSendRequest(mail), timeout.Token);
            if (result.AcceptedRecipients.Count == 0) throw new EmailDeliveryException(EmailDeliveryFailure.RecipientRejected);
        }
        catch (AuthenticationException e) { throw EmailDeliveryException.FromAuthenticationResponse(e.Message); }
        catch (SmtpCommandException e)
        {
            throw new EmailDeliveryException(e.ErrorCode == SmtpErrorCode.SenderNotAccepted
                ? EmailDeliveryFailure.SenderRejected : e.ErrorCode == SmtpErrorCode.RecipientNotAccepted
                ? EmailDeliveryFailure.RecipientRejected : EmailDeliveryFailure.SmtpRejected);
        }
        catch (OperationCanceledException) when (!ct.IsCancellationRequested) { throw new EmailDeliveryException(EmailDeliveryFailure.Timeout); }
        // Once SMTP accepted the message, a disconnect failure must not cause another delivery.
        try { await client.DisconnectAsync(true, timeout.Token); } catch { }
    }
}
