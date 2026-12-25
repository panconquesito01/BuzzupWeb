using System.Net;
using System.Net.Http.Headers;
using System.Text.Json;
using BuzzUp.Api.Hosting;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.Configuration;

namespace BuzzUp.Tests;

public sealed class EvaluationHostingTests : IDisposable
{
    private readonly string root = Path.Combine(Path.GetTempPath(), "buzzup-hosting", Guid.NewGuid().ToString("N"));

    private WebApplicationBuilder Builder(string origin = "https://buzzup-web.example.invalid",
        string connection = "Host=database.example.invalid;Database=hosted;Username=fixture;Password=synthetic")
    {
        Directory.CreateDirectory(Path.Combine(root, "wwwroot"));
        Directory.CreateDirectory(Path.Combine(root, "private"));
        File.WriteAllText(Path.Combine(root, "private", "buzzup.settings.json"), JsonSerializer.Serialize(new {
            Hosting = new { EvaluationOnly = true, EvaluationCredentials = "retired-setting-is-ignored" },
            ConnectionStrings = new { BuzzUp = connection }, Web = new { Origin = origin }
        }));
        return WebApplication.CreateBuilder(new WebApplicationOptions { EnvironmentName = "Evaluation", ContentRootPath = Path.Combine(root, "wwwroot") });
    }

    [Fact] public void Evaluation_reads_the_host_database_and_keeps_keys_media_and_mail_outside_wwwroot()
    {
        var builder = Builder();
        var settings = EvaluationHosting.Configure(builder, [])!;
        Assert.Equal(Path.Combine(root, "private"), settings.PrivateRoot);
        Assert.Contains("Database=hosted", builder.Configuration.GetConnectionString("BuzzUp"));
        Assert.Equal(Path.Combine(root, "private", "media"), builder.Configuration["Media:Root"]);
        Assert.Equal(Path.Combine(root, "private", "mail"), builder.Configuration["Email:LocalOutbox"]);
        Assert.True(Directory.Exists(Path.Combine(root, "private", "keys")));
        Assert.Equal("https://buzzup-web.example.invalid", builder.Configuration["Security:WebOrigin"]);
    }

    [Theory]
    [InlineData("http://buzzup-web.example.invalid", "Host=host.invalid;Database=hosted")]
    [InlineData("https://buzzup-web.example.invalid/path", "Host=host.invalid;Database=hosted")]
    [InlineData("https://buzzup-web.example.invalid", "Password=CONFIGURAR_EN_MONSTER")]
    public void Evaluation_rejects_incomplete_host_configuration(string origin, string connection)
    {
        var builder = Builder(origin, connection);
        Assert.Throws<InvalidOperationException>(() => EvaluationHosting.Configure(builder, []));
    }

    [Fact] public void Evaluation_rejects_private_storage_inside_the_website()
    {
        var builder = Builder();
        builder.Configuration.AddInMemoryCollection(new Dictionary<string, string?> {
            ["Hosting:PrivateRoot"] = Path.Combine(root, "wwwroot", "private")
        });
        Assert.Throws<InvalidOperationException>(() => EvaluationHosting.Configure(builder, []));
    }

    [Fact] public async Task Evaluation_allows_anonymous_https_without_a_browser_authentication_challenge()
    {
        var builder = Builder(); builder.WebHost.UseTestServer();
        var settings = EvaluationHosting.Configure(builder, [])!;
        await using var app = builder.Build();
        app.UseEvaluationSecurity();
        app.MapGet("/probe", () => "reached");
        await app.StartAsync();
        using var client = app.GetTestClient(); client.BaseAddress = new Uri("https://localhost");
        using var anonymous = await client.GetAsync("/probe");
        Assert.Equal(HttpStatusCode.OK, anonymous.StatusCode);
        Assert.False(anonymous.Headers.Contains("WWW-Authenticate"));
        Assert.Equal("reached", await anonymous.Content.ReadAsStringAsync());
        // Cached browser Basic credentials from the previous release have no effect.
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Basic", "c3ludGhldGlj");
        Assert.Equal("reached", await client.GetStringAsync("/probe"));
        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync("http://localhost/probe")).StatusCode);
    }

    [Fact] public void Services_overlay_enables_smtp_and_giphy_without_replacing_database_or_host_paths()
    {
        var builder = Builder();
        var keys = Path.Combine(root, "private", "keys"); Directory.CreateDirectory(keys);
        File.WriteAllText(Path.Combine(keys, "existing-key"), "keep-existing-keys");
        File.WriteAllText(Path.Combine(root, "private", "buzzup.services.json"), JsonSerializer.Serialize(new {
            Email = new { Provider = "Smtp", Smtp = new { Host = "smtp.example.invalid", Port = 587,
                Username = "synthetic-login", Password = "synthetic-smtp-secret", FromAddress = "sender@example.invalid" } },
            Gifs = new { Giphy = new { WebApiKey = "synthetic-web-key" } }
        }));
        EvaluationHosting.Configure(builder, []);
        Assert.Equal("Smtp", builder.Configuration["Email:Provider"]);
        Assert.Equal("synthetic-smtp-secret", builder.Configuration["Email:Smtp:Password"]);
        Assert.Equal("synthetic-web-key", builder.Configuration["Gifs:Giphy:WebApiKey"]);
        Assert.Contains("Database=hosted", builder.Configuration.GetConnectionString("BuzzUp"));
        Assert.Equal("https://buzzup-web.example.invalid", builder.Configuration["Security:WebOrigin"]);
        Assert.Equal(Path.Combine(root, "private", "tools", "ffmpeg.exe"), builder.Configuration["Media:FFmpeg"]);
        Assert.Equal("keep-existing-keys", File.ReadAllText(Path.Combine(keys, "existing-key")));
    }

    [Theory]
    [InlineData("ConnectionStrings")]
    [InlineData("Hosting")]
    [InlineData("Web")]
    [InlineData("Media")]
    public void Services_overlay_rejects_unrelated_settings(string section)
    {
        var builder = Builder();
        File.WriteAllText(Path.Combine(root, "private", "buzzup.services.json"),
            JsonSerializer.Serialize(new Dictionary<string, object> { [section] = new { Value = "must-not-override" } }));
        var error = Assert.Throws<InvalidOperationException>(() => EvaluationHosting.Configure(builder, []));
        Assert.Contains("only Email and Gifs", error.Message);
        Assert.DoesNotContain("must-not-override", error.Message);
    }

    [Fact] public void Command_line_remains_higher_priority_than_the_services_file()
    {
        var builder = Builder();
        File.WriteAllText(Path.Combine(root, "private", "buzzup.services.json"),
            "{\"Gifs\":{\"Giphy\":{\"WebApiKey\":\"file-web-key\"}}}");
        EvaluationHosting.Configure(builder, ["--Gifs:Giphy:WebApiKey=cli-web-key"]);
        Assert.Equal("cli-web-key", builder.Configuration["Gifs:Giphy:WebApiKey"]);
    }

    [Fact] public void Production_is_still_blocked()
    {
        using var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(b => b.UseEnvironment("Production"));
        var error = Record.Exception(() => factory.CreateClient());
        Assert.NotNull(error);
        Assert.Contains("Configure production email", error.ToString());
    }

    public void Dispose()
    {
        var parent = Path.GetFullPath(Path.Combine(Path.GetTempPath(), "buzzup-hosting")) + Path.DirectorySeparatorChar;
        var target = Path.GetFullPath(root);
        if (!target.StartsWith(parent, StringComparison.OrdinalIgnoreCase)) throw new InvalidOperationException("Invalid test directory.");
        if (Directory.Exists(target)) Directory.Delete(target, recursive: true);
    }
}
