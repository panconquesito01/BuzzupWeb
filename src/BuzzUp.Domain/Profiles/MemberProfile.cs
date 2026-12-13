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
    public bool CommercialConsent {get;private set;}
    public DateTimeOffset? CommercialConsentUpdatedAt {get;private set;}
    public string CommercialConsentVersion {get;private set;}="";
    public void SetCommercialConsent(bool value,string version,DateTimeOffset now){if(CommercialConsent!=value||CommercialConsentUpdatedAt is null){CommercialConsent=value;CommercialConsentVersion=version;CommercialConsentUpdatedAt=now;}}
    public int Revision { get; private set; }
    public DateTimeOffset? UpdatedAt { get; private set; }
    public string Gender { get; private set; } = "";
    public string Pronouns { get; private set; } = "";
    public string Country { get; private set; } = "";
    public string City { get; private set; } = "";
    public string Website { get; private set; } = "";
    public string SecondaryPhone { get; private set; } = "";
    public string PreferredLocale { get; private set; } = "es";
    public string[] Interests { get; private set; } = [];
    public bool ShowGender { get; private set; }
    public bool ShowPronouns { get; private set; }
    public bool ShowLocation { get; private set; }
    public bool ShowWebsite { get; private set; }
    public bool ShowInterests { get; private set; }
    public void Touch(DateTimeOffset now){UpdatedAt=now;Revision++;}
    public void SetDetails(ProfileDetails input){var d=input.Validated();Gender=d.Gender;Pronouns=d.Pronouns;Country=d.Country;City=d.City;Website=d.Website;SecondaryPhone=d.SecondaryPhone;PreferredLocale=d.Locale;Interests=d.Interests??[];ShowGender=d.ShowGender;ShowPronouns=d.ShowPronouns;ShowLocation=d.ShowLocation;ShowWebsite=d.ShowWebsite;ShowInterests=d.ShowInterests;}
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
            LastName = TextRules.Required(lastName, 60, "name_invalid"), BirthDate = birthDate, JoinedAt = now,UpdatedAt=now };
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
