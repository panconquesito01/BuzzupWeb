using BuzzUp.Application;
using BuzzUp.Domain.Common;
using Microsoft.Extensions.Configuration;
namespace BuzzUp.Infrastructure.Media;

public sealed class UploadGate(IConfiguration config) : IUploadGate
{
    private readonly int perAccount = config.GetValue("Media:MaxUploadsPerAccount", 2);
    private readonly int total = config.GetValue("Media:MaxQueuedUploads", 8);
    private readonly SemaphoreSlim processing = new(Math.Max(1, config.GetValue("Media:MaxConcurrentConversions", 1)));
    private readonly Dictionary<Guid, int> active = [];
    private int count;

    public IDisposable Enter(Guid account)
    {
        lock (active)
        {
            var mine = active.GetValueOrDefault(account);
            if (count >= total || mine >= perAccount) throw new RuleViolation("media_queue_full");
            active[account] = mine + 1; count++;
        }
        return new Lease(() => { lock (active) { if (--active[account] == 0) active.Remove(account); count--; } });
    }
    /// <summary>Held only while FFmpeg works, never while a slow client sends its file.</summary>
    internal async Task<IDisposable> ProcessAsync(CancellationToken ct)
    {
        if (!await processing.WaitAsync(TimeSpan.FromSeconds(45), ct)) throw new RuleViolation("media_queue_full");
        return new Lease(() => processing.Release());
    }
    private sealed class Lease(Action release) : IDisposable
    {
        private Action? pending = release;
        public void Dispose() => Interlocked.Exchange(ref pending, null)?.Invoke();
    }
}
