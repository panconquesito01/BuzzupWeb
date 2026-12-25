using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Npgsql;
namespace BuzzUp.Infrastructure.Persistence;

/// <summary>
/// Applies pending migrations before the hosted API accepts requests. EF Core locks the history table,
/// so two processes starting together do not apply the same migration twice.
/// </summary>
public static class DatabaseUpgrade
{
    /// <param name="journal">Private text file with the outcome; hosting panels rarely show startup errors.</param>
    public static async Task ApplyAsync(BuzzUpDbContext db, ILogger logger, string? journal = null, CancellationToken ct = default)
    {
        db.Database.SetCommandTimeout(TimeSpan.FromMinutes(3));
        for (var attempt = 1; ; attempt++)
        {
            try
            {
                var pending = (await db.Database.GetPendingMigrationsAsync(ct)).ToArray();
                if (pending.Length == 0) return;
                logger.LogInformation("Applying {Count} database migrations up to {Migration}.", pending.Length, pending[^1]);
                await db.Database.MigrateAsync(ct);
                logger.LogInformation("Database updated to {Migration}.", pending[^1]);
                Write(journal, "updated to " + pending[^1]);
                return;
            }
            catch (NpgsqlException e) when (e.IsTransient && attempt < 4)
            {
                logger.LogWarning("The database is not reachable yet (attempt {Attempt}).", attempt);
                await Task.Delay(TimeSpan.FromSeconds(attempt * 3), ct);
            }
            catch (Exception e)
            {
                // Never serve new code over an old schema. The connection string must not reach the journal.
                var reason = e is PostgresException p ? $"{p.SqlState}: {p.MessageText}" : e.GetType().Name;
                logger.LogCritical("The database could not be updated: {Reason}", reason);
                Write(journal, "FAILED " + reason);
                throw;
            }
        }
    }
    private static void Write(string? journal, string line)
    {
        if (journal is null) return;
        try { File.AppendAllText(journal, $"{DateTimeOffset.UtcNow:u} {line}{Environment.NewLine}"); }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { }
    }
}
