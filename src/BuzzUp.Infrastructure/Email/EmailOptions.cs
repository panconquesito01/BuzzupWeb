namespace BuzzUp.Infrastructure.Email;

public sealed class EmailOptions
{
    public string Provider { get; set; } = "Local";
    public SmtpOptions Smtp { get; set; } = new();
}
public sealed class SmtpOptions
{
    public string Host { get; set; } = "smtp-relay.brevo.com";
    public int Port { get; set; } = 587;
    public string Username { get; set; } = "";
    public string Password { get; set; } = "";
    public string FromAddress { get; set; } = "";
    public string FromName { get; set; } = "BuzzUp";
}
