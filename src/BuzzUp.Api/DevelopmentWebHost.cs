using System.Diagnostics;
using System.Net.NetworkInformation;
using System.Text.RegularExpressions;

namespace BuzzUp.Api;

// Local development adapter only. No dependency from Domain/Application to this process host.
internal sealed partial class DevelopmentWebHost(
    IWebHostEnvironment environment, IConfiguration configuration,
    ILogger<DevelopmentWebHost> logger) : BackgroundService
{
    private const string WebUrl = "http://localhost:3000/";
    private readonly SemaphoreSlim logLock = new(1, 1);
    private StreamWriter? log;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        Process? child = null;
        IDisposable? processJob = null;
        Task[] pumps = [];
        try
        {
            var root = Path.GetFullPath(Path.Combine(environment.ContentRootPath, "../.."));
            var web = Path.Combine(root, "apps", "web");
            var folder = Path.Combine(root, ".data", "logs");
            Directory.CreateDirectory(folder);
            log = new StreamWriter(new FileStream(Path.Combine(folder, "web-startup.log"),
                FileMode.Append, FileAccess.Write, FileShare.ReadWrite)) { AutoFlush = true };
            await RecordAsync($"BuzzUp development web startup {DateTimeOffset.UtcNow:O}");
            using var http = new HttpClient(new HttpClientHandler { UseProxy = false }) { Timeout = TimeSpan.FromSeconds(2) };
            var webReady = await ReadyAsync(http, "http://127.0.0.1:3000/", stoppingToken);
            var portOccupied = IPGlobalProperties.GetIPGlobalProperties().GetActiveTcpListeners().Any(endpoint => endpoint.Port == 3000);
            if (!webReady && !portOccupied)
            {
                var node = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "nodejs", "node.exe");
                if (!File.Exists(node)) node = OperatingSystem.IsWindows() ? "node.exe" : "node";
                var cli = Path.Combine(root, "node_modules", "next", "dist", "bin", "next");
                if (!File.Exists(cli)) throw new InvalidOperationException("Next.js is missing. Run npm ci from the BuzzUp root.");
                var info = new ProcessStartInfo(node) {
                    WorkingDirectory = web, UseShellExecute = false, CreateNoWindow = true,
                    RedirectStandardOutput = true, RedirectStandardError = true
                };
                foreach (var arg in new[] { cli, "dev", "--hostname", "127.0.0.1", "--port", "3000" }) info.ArgumentList.Add(arg);
                child = Process.Start(info) ?? throw new InvalidOperationException("Could not start Next.js.");
                if (OperatingSystem.IsWindows()) processJob = new DevelopmentProcessJob(child);
                await RecordAsync($"Node executable: {node}; Next PID: {child.Id}; cwd: {web}");
                pumps = [PumpAsync(child.StandardOutput, stoppingToken), PumpAsync(child.StandardError, stoppingToken)];
            }
            else await RecordAsync("Port 3000 is already occupied. Waiting for its existing server; no duplicate Next process will be started or stopped by this host.");

            var deadline = DateTimeOffset.UtcNow.AddSeconds(90);
            var ready = false;
            while (!stoppingToken.IsCancellationRequested && DateTimeOffset.UtcNow < deadline)
            {
                if (child is not null && child.HasExited)
                    throw new InvalidOperationException($"Next.js exited with code {child.ExitCode}. See .data/logs/web-startup.log.");
                if (await ReadyAsync(http, "http://127.0.0.1:3000/", stoppingToken)
                    && await ReadyAsync(http, "http://127.0.0.1:5124/health/ready", stoppingToken)) { ready = true; break; }
                await Task.Delay(500, stoppingToken);
            }
            if (!ready) throw new InvalidOperationException("Web/API readiness timed out. See .data/logs/web-startup.log.");
            await RecordAsync($"BuzzUp ready: {WebUrl}");
            if (configuration.GetValue<bool>("Development:OpenBrowser"))
            {
                try
                {
                    using var browser = Process.Start(new ProcessStartInfo(WebUrl) { UseShellExecute = true });
                    await RecordAsync("Requested the default browser after web/API readiness.");
                }
                catch (Exception e) { logger.LogWarning(e, "Open {WebUrl} in your browser.", WebUrl); }
            }
            await Task.Delay(Timeout.Infinite, stoppingToken);
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { }
        catch (Exception e)
        {
            logger.LogError(e, "The development web could not start. See .data/logs/web-startup.log.");
            await RecordAsync(e.ToString());
        }
        finally
        {
            if (child is not null)
            {
                try { if (!child.HasExited) { child.Kill(entireProcessTree: true); await child.WaitForExitAsync(); } }
                catch (Exception e) { logger.LogWarning(e, "Could not stop the development web process."); }
            }
            processJob?.Dispose();
            child?.Dispose();
            try { await Task.WhenAll(pumps); } catch (OperationCanceledException) { }
            if (log is not null) await log.DisposeAsync();
        }
    }

    private async Task PumpAsync(StreamReader reader, CancellationToken ct)
    {
        while (await reader.ReadLineAsync(ct) is { } line) await RecordAsync(line);
    }

    private async Task RecordAsync(string message)
    {
        var safe = SensitiveQuery().Replace(message, "$1[redacted]");
        logger.LogInformation("{WebOutput}", safe);
        await logLock.WaitAsync();
        try { if (log is not null) await log.WriteLineAsync(safe); }
        finally { logLock.Release(); }
    }

    private static async Task<bool> ReadyAsync(HttpClient http, string url, CancellationToken ct)
    {
        try { using var response = await http.GetAsync(url, ct); return response.IsSuccessStatusCode; }
        catch (HttpRequestException) { return false; }
        catch (OperationCanceledException) when (!ct.IsCancellationRequested) { return false; }
    }

    [GeneratedRegex("([?&](?:code|token|accountId)=)[^&\\s]+", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex SensitiveQuery();
}
