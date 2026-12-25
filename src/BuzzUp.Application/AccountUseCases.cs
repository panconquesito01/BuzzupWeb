using System.Net.Mail;
using BuzzUp.Domain.Common;
using BuzzUp.Domain.Profiles;

namespace BuzzUp.Application;

public sealed class AccountUseCases(IAccounts accounts, IClock clock,ILegalPolicy legal)
{
    public Task<AuthOutcome> RegisterAsync(RegisterRequest request, CancellationToken ct)
    {
        legal.Validate(request.Agreements);
        if (!request.AcceptTerms) throw new RuleViolation("terms_required");
        if (string.IsNullOrWhiteSpace(request.Email) || request.Email.Length > 254 ||
            !MailAddress.TryCreate(request.Email.Trim(), out var email) || email.Address != request.Email.Trim())
            throw new RuleViolation("email_invalid");
        if (request.Password is null || request.Password.Length is < 15 or > 128)
            throw new RuleViolation("password_length");
        if (ReservedUsernames.Contains(request.Username)) throw new RuleViolation("username_reserved");
        var profile = MemberProfile.Create(Guid.CreateVersion7(), request.Username, request.FirstName,
            request.LastName, request.BirthDate, clock.UtcNow);
        profile.SetDetails(new ProfileDetails(Locale:request.Locale));
        return accounts.CreateAsync(profile, email.Address, request.Password, ct, request.Locale,request.Agreements);
    }
}
