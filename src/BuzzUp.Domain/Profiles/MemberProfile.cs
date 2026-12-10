using System.Text.RegularExpressions;
using BuzzUp.Domain.Common;

namespace BuzzUp.Domain.Profiles;

public sealed class MemberProfile
{
    private MemberProfile() { }
    public Guid Id { get; private set; }
    public string Username { get; private set; } = "";
    public string FirstName { get; private set; } = "";
    public string LastName { get; private set; } = "";
    public DateOnly BirthDate { get; private set; }
    public string Bio { get; private set; } = "";
    public bool ShowRealName { get; private set; }
    public Guid? AvatarId { get; private set; }
    public Guid? CoverId { get; private set; }
    public void SetPictures(Guid? avatar, Guid? cover) { AvatarId=avatar; CoverId=cover; }
    public string Accent { get; private set; } = "coral";
    public DateTimeOffset JoinedAt { get; private set; }

    public static MemberProfile Create(Guid id, string username, string firstName, string lastName,
        DateOnly birthDate, DateTimeOffset now)
    {
        username = TextRules.Required(username, 24, "username_invalid").ToLowerInvariant();
        if (!Regex.IsMatch(username, "^[a-z0-9][a-z0-9._]{1,22}[a-z0-9]$", RegexOptions.CultureInvariant)
            || new[] { "admin", "buzzup", "support", "moderator", "api", "settings" }.Contains(username))
            throw new RuleViolation("username_invalid");
        if (birthDate > DateOnly.FromDateTime(now.UtcDateTime).AddYears(-18) || birthDate.Year < 1900)
            throw new RuleViolation("adult_account_required");
        return new() { Id = id, Username = username, FirstName = TextRules.Required(firstName, 60, "name_invalid"),
            LastName = TextRules.Required(lastName, 60, "name_invalid"), BirthDate = birthDate, JoinedAt = now };
    }

    public string DisplayName => ShowRealName ? $"{FirstName} {LastName}" : Username;
    public void UpdateIdentity(string firstName, string lastName, DateOnly birthDate, DateTimeOffset now)
    {
        var validated = Create(Id, Username, firstName, lastName, birthDate, now);
        FirstName = validated.FirstName; LastName = validated.LastName; BirthDate = validated.BirthDate;
    }
    public void Update(string bio, bool showRealName)
    {
        if (new System.Globalization.StringInfo(bio.Trim()).LengthInTextElements > 280)
            throw new RuleViolation("bio_too_long");
        Bio = bio.Trim();
        ShowRealName = showRealName;
    }
}
