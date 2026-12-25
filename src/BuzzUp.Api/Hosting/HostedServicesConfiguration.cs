namespace BuzzUp.Api.Hosting;

// A services-only overlay must never change the database or server storage paths.
internal static class HostedServicesConfiguration
{
    public static void Add(ConfigurationManager configuration, string privateRoot)
    {
        var file = Path.Combine(privateRoot, "buzzup.services.json");
        if (!File.Exists(file)) return; // Existing installations keep their main settings.
        using var services = new ConfigurationManager();
        services.AddJsonFile(file, optional: false, reloadOnChange: false);
        if (services.GetChildren().Any(section => !section.Key.Equals("Email", StringComparison.OrdinalIgnoreCase)
            && !section.Key.Equals("Gifs", StringComparison.OrdinalIgnoreCase)))
            throw new InvalidOperationException("buzzup.services.json may contain only Email and Gifs settings.");
        configuration.AddInMemoryCollection(services.AsEnumerable());
    }
}
