namespace BuzzUp.Domain.Profiles;

/// <summary>Names that could be mistaken for the BuzzUp team. Checked only at registration, so existing accounts keep working.</summary>
public static class ReservedUsernames
{
    private static readonly HashSet<string> Names = new(StringComparer.Ordinal) {
        "admin", "admins", "administrator", "administrador", "administradora", "administracion", "administration",
        "mod", "mods", "moderator", "moderators", "moderador", "moderadora", "moderacion", "moderation",
        "support", "soporte", "suporte", "help", "helpdesk", "ayuda", "ajuda", "aide", "hilfe",
        "security", "seguridad", "seguranca", "securite", "sicherheit", "system", "sistema", "root",
        "staff", "team", "equipo", "equipe", "official", "oficial", "officiel", "offiziell",
        "api", "settings", "legal", "privacy", "privacidad", "abuse", "contact", "contacto", "info",
        "noreply", "postmaster", "webmaster", "billing", "pagos", "payments", "verified", "verificado",
        "everyone", "all", "null", "undefined", "deleted" };

    public static bool Contains(string? username)
    {
        var name = new string((username ?? "").Trim().ToLowerInvariant().Where(c => c is not ('.' or '_')).ToArray());
        // support24, admin.1 and similar variants are as misleading as the bare word.
        return name.Contains("buzzup", StringComparison.Ordinal) || name.StartsWith("deleted", StringComparison.Ordinal)
            || Names.Contains(name) || Names.Contains(name.TrimEnd("0123456789".ToCharArray()));
    }
}
