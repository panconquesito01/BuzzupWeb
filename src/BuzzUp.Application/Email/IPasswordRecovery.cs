namespace BuzzUp.Application;

public sealed record RecoverPasswordRequest(string Email, string Locale = "es");
public sealed record ResetPasswordRequest(Guid AccountId, string Code, string Password);
public interface IPasswordRecovery
{
    Task RequestAsync(RecoverPasswordRequest request, CancellationToken ct);
    Task<AuthOutcome> ResetAsync(ResetPasswordRequest request, CancellationToken ct);
}
