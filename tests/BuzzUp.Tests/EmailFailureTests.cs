using BuzzUp.Infrastructure.Email;

namespace BuzzUp.Tests;

public sealed class EmailFailureTests
{
    [Theory]
    [InlineData("525 5.7.1 Unauthorized IP address alice@example.invalid token=private", EmailDeliveryFailure.IpNotAuthorized)]
    [InlineData("535: Authentication failed alice@example.invalid secret-value", EmailDeliveryFailure.InvalidCredentials)]
    [InlineData("Unrecognized provider error alice@example.invalid token=private", EmailDeliveryFailure.AuthenticationRejected)]
    public void Authentication_diagnostics_distinguish_ip_and_credentials_without_retaining_sensitive_response(string response, EmailDeliveryFailure expected)
    {
        var error = EmailDeliveryException.FromAuthenticationResponse(response);
        Assert.Equal(expected, error.Reason);
        Assert.Equal(expected.ToString(), error.Message);
        Assert.DoesNotContain("alice@example.invalid", error.ToString());
        Assert.DoesNotContain("private", error.ToString());
        Assert.DoesNotContain("secret-value", error.ToString());
        Assert.Null(error.InnerException);
    }
}
