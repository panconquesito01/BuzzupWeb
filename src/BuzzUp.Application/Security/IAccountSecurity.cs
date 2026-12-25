namespace BuzzUp.Application;
public sealed record SecurityProof(string Password,string Code="");
public sealed record AuthenticatorSetup(string Key,string Uri);
public sealed record PasskeySummary(string Id,string Name,DateTimeOffset CreatedAt);
public sealed record SecurityOverview(bool TwoFactorEnabled,int RecoveryCodesLeft,IReadOnlyList<PasskeySummary> Passkeys,DateTimeOffset? CreatedAt,DateTimeOffset? LastLoginAt,bool EmailVerified);
public interface IAccountSecurity{
 Task<SecurityOverview> OverviewAsync(Guid actor,CancellationToken ct);
 Task<AuthenticatorSetup> SetupAsync(Guid actor,SecurityProof proof,CancellationToken ct);
 Task<IReadOnlyList<string>> EnableAsync(Guid actor,SecurityProof proof,CancellationToken ct);
 Task DisableAsync(Guid actor,SecurityProof proof,CancellationToken ct);
 Task<IReadOnlyList<string>> RecoveryCodesAsync(Guid actor,SecurityProof proof,CancellationToken ct);
 Task CancelLoginAsync();
 Task CloseOtherSessionsAsync(Guid actor,CancellationToken ct);
 Task RequestDeletionAsync(Guid actor,SecurityProof proof,CancellationToken ct);
 Task<AuthOutcome> CompleteLoginAsync(string code,bool recovery,CancellationToken ct);
}
public interface IPasskeyAccounts{
 Task<string> CreateOptionsAsync(Guid actor,SecurityProof proof,CancellationToken ct);
 Task AddAsync(Guid actor,string credential,string name,CancellationToken ct);
 Task RemoveAsync(Guid actor,string id,SecurityProof proof,CancellationToken ct);
 Task<string> RequestOptionsAsync(CancellationToken ct);
 Task<AuthOutcome> SignInAsync(string credential,CancellationToken ct);
}
