namespace BuzzUp.Domain.Common;
public static class SupportedLocales
{
    public static bool Contains(string? value) => value is "es" or "en" or "pt" or "fr" or "de" or "ru" or "zh" or "ja";
    public static string Normalize(string? value) { var code=value?.Trim().ToLowerInvariant(); return Contains(code)?code!:"es"; }
}
