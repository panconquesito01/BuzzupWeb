using System.Net;
using System.Text.Json;
using BuzzUp.Application;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;

namespace BuzzUp.Tests;

public sealed partial class ApiTests
{
    [Fact] public async Task Hosted_evaluation_opens_public_routes_and_registration_while_account_routes_still_require_login()
    {
        var privateRoot = Path.Combine(mail, "hosting-private"); Directory.CreateDirectory(privateRoot);
        var connection = new NpgsqlConnectionStringBuilder(Admin) { Database = database }.ConnectionString;
        await File.WriteAllTextAsync(Path.Combine(privateRoot, "buzzup.settings.json"), JsonSerializer.Serialize(new {
            Hosting = new { EvaluationOnly = true, EvaluationCredentials = "old-setting-is-no-longer-required" },
            ConnectionStrings = new { BuzzUp = connection }, Web = new { Origin = "https://localhost" }
        }));
        await File.WriteAllTextAsync(Path.Combine(privateRoot, "buzzup.services.json"), JsonSerializer.Serialize(new {
            Email = new { Provider = "Local", Smtp = new { Password = "synthetic-never-public-smtp-secret" } },
            Gifs = new { Giphy = new { WebApiKey = "synthetic-giphy-browser-key" } }
        }));
        await using var hosted = factory.WithWebHostBuilder(b => b.UseEnvironment("Evaluation").UseSetting("Hosting:PrivateRoot", privateRoot));
        using var browser = hosted.CreateClient(new() { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false, HandleCookies = true });
        using var health = await browser.GetAsync("/health/ready");
        Assert.Equal(HttpStatusCode.OK, health.StatusCode);
        Assert.False(health.Headers.Contains("WWW-Authenticate"));
        using var feed = await browser.GetAsync("/api/v1/feed");
        Assert.Equal(HttpStatusCode.OK, feed.StatusCode);
        using var gifs = await browser.GetAsync("/api/v1/gifs/config");
        Assert.Equal(HttpStatusCode.OK, gifs.StatusCode);
        var publicJson = await gifs.Content.ReadAsStringAsync();
        var gifConfig = JsonSerializer.Deserialize<GifCatalogConfiguration>(publicJson, new JsonSerializerOptions(JsonSerializerDefaults.Web))!;
        Assert.True(gifConfig.Enabled);
        Assert.Equal("synthetic-giphy-browser-key", gifConfig.WebApiKey);
        Assert.DoesNotContain("synthetic-never-public-smtp-secret", publicJson);
        Assert.DoesNotContain(connection, publicJson);
        Assert.Equal(HttpStatusCode.NotFound, (await browser.GetAsync("/buzzup.services.json")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await browser.GetAsync("/private/buzzup.services.json")).StatusCode);
        using var account = await browser.GetAsync("/api/v1/me");
        Assert.Equal(HttpStatusCode.Unauthorized, account.StatusCode);
        Assert.False(account.Headers.Contains("WWW-Authenticate"));
        using var publish = await Write(browser, HttpMethod.Post, "/posts", Post("Unauthenticated publishing must remain blocked"));
        Assert.Equal(HttpStatusCode.Unauthorized, publish.StatusCode);
        Assert.False(publish.Headers.Contains("WWW-Authenticate"));
        var key = "open" + Guid.NewGuid().ToString("N")[..10];
        var policy = hosted.Services.GetRequiredService<ILegalPolicy>();
        var request = new RegisterRequest(key + "@example.invalid", "synthetic registration passphrase 42", key,
            "Synthetic", "Registration", new(1990, 1, 1), true, "es", new(policy.Version, true, true, true, true));
        using var registered = await Write(browser, HttpMethod.Post, "/auth/register", request);
        Assert.Equal(HttpStatusCode.Accepted, registered.StatusCode);
        Assert.False(registered.Headers.Contains("WWW-Authenticate"));
    }
}
