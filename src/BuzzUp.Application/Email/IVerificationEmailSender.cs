namespace BuzzUp.Application;

public sealed record ResendConfirmationRequest(string Email, string Locale = "es");
public enum AccountEmailAction { ConfirmEmail, ResetPassword, RegistrationAttempt }
public sealed record VerificationEmail(Guid AccountId, string To, string VerificationUrl, string Locale,
    AccountEmailAction Action = AccountEmailAction.ConfirmEmail);
public interface IVerificationEmailSender
{
    Task SendAsync(VerificationEmail message, CancellationToken ct);
}
