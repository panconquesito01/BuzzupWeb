namespace BuzzUp.Domain.Common;

public sealed class RuleViolation(string code) : Exception(code)
{
    public string Code { get; } = code;
}

public static class TextRules
{
    public static string Required(string? value, int maximum, string code)
    {
        var text = value?.Trim() ?? "";
        if (text.Length == 0 || new System.Globalization.StringInfo(text).LengthInTextElements > maximum)
            throw new RuleViolation(code);
        return text;
    }
}
