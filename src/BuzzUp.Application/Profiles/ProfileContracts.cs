namespace BuzzUp.Application;
public sealed record PublicProfileDetails(string? Gender,string? Pronouns,string? Country,string? City,string? Website,string[] Interests);
public sealed record ProfilePictureChange(Guid OwnerId,Guid MediaId,string Kind,DateTimeOffset At);
