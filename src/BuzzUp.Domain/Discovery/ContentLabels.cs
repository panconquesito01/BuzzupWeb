using System.Text;
using System.Text.RegularExpressions;
using BuzzUp.Domain.Common;
namespace BuzzUp.Domain.Discovery;
public static partial class ContentLabels
{
    public static string Topic(string value)
    {
        var label = (value ?? "").Normalize(NormalizationForm.FormKC).Trim().ToLowerInvariant();
        label = Spaces().Replace(label, "-");
        if (label.Length is < 2 or > 40 || !Category().IsMatch(label) || label == "all") throw new RuleViolation("topic_invalid");
        return label;
    }
    public static string[] Hashtags(string body) => Tags().Matches((body ?? "").Normalize(NormalizationForm.FormKC))
        .Select(m => m.Groups[1].Value.ToLowerInvariant()).Distinct().Take(21).ToArray();
    [GeneratedRegex(@"[\s-]+", RegexOptions.CultureInvariant)] private static partial Regex Spaces();
    [GeneratedRegex(@"^[\p{L}\p{N}][\p{L}\p{M}\p{N}_-]*[\p{L}\p{M}\p{N}]$", RegexOptions.CultureInvariant)] private static partial Regex Category();
    [GeneratedRegex(@"(?<![\p{L}\p{M}\p{N}_])#([\p{L}\p{N}_][\p{L}\p{M}\p{N}_]{0,49})(?![\p{L}\p{M}\p{N}_])", RegexOptions.CultureInvariant)] private static partial Regex Tags();
}
public sealed record PostTag(Guid PostId, string Tag);
