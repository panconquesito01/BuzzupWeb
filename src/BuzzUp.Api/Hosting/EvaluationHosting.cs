using Microsoft.AspNetCore.DataProtection;

namespace BuzzUp.Api.Hosting;

// Evaluation hosting configuration. Application authentication protects account operations.
public sealed record EvaluationSettings(string PrivateRoot);

public static class EvaluationHosting
{
    public static EvaluationSettings? Configure(WebApplicationBuilder builder, string[] args)
    {
        if (!builder.Environment.IsEnvironment("Evaluation")) return null;
        var contentRoot = Path.GetFullPath(builder.Environment.ContentRootPath);
        var privateRoot = Path.GetFullPath(builder.Configuration["Hosting:PrivateRoot"] ?? Path.Combine(contentRoot, "..", "private"));
        if (Inside(privateRoot, contentRoot))
            throw new InvalidOperationException("Hosting:PrivateRoot must be outside the website root.");
        builder.Configuration.AddJsonFile(Path.Combine(privateRoot, "buzzup.settings.json"), optional: false, reloadOnChange: false);
        HostedServicesConfiguration.Add(builder.Configuration, privateRoot);
        builder.Configuration.AddEnvironmentVariables().AddCommandLine(args);
        if (!builder.Configuration.GetValue<bool>("Hosting:EvaluationOnly"))
            throw new InvalidOperationException("Hosting:EvaluationOnly must be enabled for this host.");
        var origin = builder.Configuration["Web:Origin"];
        if (!Uri.TryCreate(origin, UriKind.Absolute, out var web) || web.Scheme != "https"
            || web.UserInfo.Length != 0 || web.GetLeftPart(UriPartial.Authority) != origin)
            throw new InvalidOperationException("Web:Origin must be an HTTPS origin without a path.");
        if (string.IsNullOrWhiteSpace(builder.Configuration.GetConnectionString("BuzzUp"))
            || builder.Configuration.GetConnectionString("BuzzUp")!.Contains("CONFIGURAR", StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("Configure ConnectionStrings:BuzzUp with the hosting database connection.");
        builder.Configuration.AddInMemoryCollection(new Dictionary<string, string?> {
            ["Security:WebOrigin"] = origin,
            ["Media:Root"] = Path.Combine(privateRoot, "media"),
            ["Email:LocalOutbox"] = Path.Combine(privateRoot, "mail"),
            ["Media:FFmpeg"] = Path.Combine(privateRoot, "tools", "ffmpeg.exe"),
            ["Media:FFprobe"] = Path.Combine(privateRoot, "tools", "ffprobe.exe")
        });
        var keys = Path.Combine(privateRoot, "keys");
        Directory.CreateDirectory(keys);
        builder.Services.AddDataProtection().SetApplicationName("BuzzUp.Evaluation")
            .PersistKeysToFileSystem(new DirectoryInfo(keys));
        return new(privateRoot);
    }

    private static bool Inside(string path, string root) => path.Equals(root, StringComparison.OrdinalIgnoreCase)
        || path.StartsWith(Path.TrimEndingDirectorySeparator(root) + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase);

    public static IApplicationBuilder UseEvaluationSecurity(this IApplicationBuilder app)
    {
        return app.Use(async (context, next) => {
            context.Response.Headers.CacheControl = "no-store";
            context.Response.Headers["X-Robots-Tag"] = "noindex, nofollow";
            if (!context.Request.IsHttps) { context.Response.StatusCode = 400; return; }
            await next(context);
        });
    }
}
