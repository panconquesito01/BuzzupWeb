using System.Text.RegularExpressions;

namespace BuzzUp.Infrastructure.Email;

public enum EmailDeliveryFailure { IpNotAuthorized, InvalidCredentials, AuthenticationRejected, SenderRejected, RecipientRejected, SmtpRejected, Timeout }

// Contains safe metadata only. Do not retain provider messages or inner exceptions with addresses/tokens.
public sealed class EmailDeliveryException(EmailDeliveryFailure reason) : Exception(reason.ToString())
{
    public EmailDeliveryFailure Reason { get; } = reason;
    public static EmailDeliveryException FromAuthenticationResponse(string response)
    {
        var code = Regex.Match(response, @"(?:^|\s)(525|535)(?:[\s:-]|$)").Groups[1].Value;
        return new(code == "525" ? EmailDeliveryFailure.IpNotAuthorized
            : code == "535" ? EmailDeliveryFailure.InvalidCredentials : EmailDeliveryFailure.AuthenticationRejected);
    }
}
