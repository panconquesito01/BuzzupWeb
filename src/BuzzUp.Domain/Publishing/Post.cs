using BuzzUp.Domain.Common;

namespace BuzzUp.Domain.Publishing;

public enum ContentCategory { General, Sensitive, Explicit }
public enum PostAudience { Public, Followers }

public sealed class Post
{
    private Post() { }
    public Guid Id { get; private set; }
    public Guid AuthorId { get; private set; }
    public Guid RequestId { get; private set; }
    public string ProfileChange { get; private set; } = "";
    public void MarkProfileChange(string kind){if(kind is not("avatar" or "cover"))throw new RuleViolation("request_invalid");ProfileChange=kind;}
    public string? GifId { get; private set; }
    public void SetGif(string? id) { if (id is not null && (id.Length is < 1 or > 100 || !id.All(char.IsAsciiLetterOrDigit))) throw new RuleViolation("gif_invalid"); GifId = id; }
    public string Body { get; private set; } = "";
    public string Topic { get; private set; } = "general";
    public ContentCategory Category { get; private set; }
    public PostAudience Audience { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }
    public bool Withdrawn { get; private set; }
    public bool IsSample { get; private set; }
    public bool AllowDownloads { get; private set; }
    public bool IsReel { get; private set; }
    public void ChangeDownloads(Guid actor,bool value){if(actor!=AuthorId)throw new RuleViolation("not_owner");AllowDownloads=value;}
    public void ConfigureMedia(bool allowDownloads, bool isReel) { AllowDownloads = allowDownloads; IsReel = isReel; }
    public string? Illustration { get; private set; }

    public static Post Create(Guid authorId, Guid requestId, string body, string topic,
        PostAudience audience, ContentCategory category, DateTimeOffset now,bool hasMedia=false)
    {
        if (authorId == Guid.Empty || requestId == Guid.Empty) throw new RuleViolation("request_invalid");
        if (category != ContentCategory.General) throw new RuleViolation("restricted_content_not_enabled");
        topic = BuzzUp.Domain.Discovery.ContentLabels.Topic(topic);
        if (BuzzUp.Domain.Discovery.ContentLabels.Hashtags(body).Length > 20) throw new RuleViolation("hashtags_limit");
        if (!Enum.IsDefined(audience)) throw new RuleViolation("audience_invalid");
        return new() { Id = Guid.CreateVersion7(), AuthorId = authorId, RequestId = requestId,
            Body = hasMedia&&string.IsNullOrWhiteSpace(body)?"":TextRules.Required(body, 10_000, "post_body_invalid"), Topic = topic,
            Audience = audience, Category = category, CreatedAt = now };
    }

    public void MarkAsSample(string? illustration = null) { IsSample = true; Illustration = illustration; }
    public void Withdraw(Guid actorId)
    {
        if (actorId != AuthorId) throw new RuleViolation("not_owner");
        Withdrawn = true;
    }
}

public sealed record PostLike(Guid PostId, Guid AccountId);
public sealed record SavedPost(Guid PostId, Guid AccountId);
