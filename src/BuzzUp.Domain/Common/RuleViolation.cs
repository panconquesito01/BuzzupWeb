namespace BuzzUp.Domain.Common;

public sealed class RuleViolation(string code) : Exception(code)
{
    public string Code { get; } = code;
}

public static class TextRules
{
    // The longest standard emoji sequences stay under this size; stacked combining marks do not.
    private const int MaximumElementLength = 32;

    public static string Required(string? value, int maximum, string code)
    {
        var text = value?.Trim() ?? "";
        if (text.Length == 0) throw new RuleViolation(code);
        return Limited(text, maximum, code);
    }

    /// <summary>Counts visible characters, and also bounds the stored size so invisible marks cannot bypass the limit.</summary>
    public static string Limited(string? value, int maximum, string code)
    {
        var text = value?.Trim() ?? throw new RuleViolation(code);
        if (text.Length > (long)maximum * 4 || text.Contains('\0')) throw new RuleViolation(code);
        var count = 0;
        for (var rest = text.AsSpan(); rest.Length > 0; count++)
        {
            var length = System.Globalization.StringInfo.GetNextTextElementLength(rest);
            if (length > MaximumElementLength || count >= maximum) throw new RuleViolation(code);
            rest = rest[length..];
        }
        return text;
    }
}
