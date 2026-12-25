using System.Net;
using System.Text.Json;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Npgsql;
namespace BuzzUp.Tests;

/// <summary>Uses the real Evaluation host over a database left at the previous version, with data.</summary>
public sealed class DatabaseUpgradeTests : IAsyncLifetime
{
    private const string Previous = "20261215204902_NotificationRealtimeSignals";
    private readonly string database = "buzzup_test_" + Guid.NewGuid().ToString("N");
    private readonly string root = Path.Combine(Path.GetTempPath(), "buzzup-upgrade", Guid.NewGuid().ToString("N"));
    private static string Admin => Environment.GetEnvironmentVariable("BUZZUP_TEST_CONNECTION") ?? "Host=127.0.0.1;Port=54329;Database=postgres;Username=buzzup;Password=buzzup_local_only";
    private string Connection => new NpgsqlConnectionStringBuilder(Admin) { Database = database }.ConnectionString;
    private string Journal => Path.Combine(root, "database-updates.log");
    private BuzzUpDbContext Context() => new(new DbContextOptionsBuilder<BuzzUpDbContext>().UseNpgsql(Connection).Options);

    public async Task InitializeAsync()
    {
        Directory.CreateDirectory(root);
        File.WriteAllText(Path.Combine(root, "buzzup.settings.json"), JsonSerializer.Serialize(new {
            Hosting = new { EvaluationOnly = true }, ConnectionStrings = new { BuzzUp = Connection }, Web = new { Origin = "https://buzzup-web.example.invalid" } }));
        await Sql(Admin, $"CREATE DATABASE \"{database}\"");
        await using var db = Context(); await db.GetService<IMigrator>().MigrateAsync(Previous);
    }
    public async Task DisposeAsync()
    {
        NpgsqlConnection.ClearAllPools(); await Sql(Admin, $"DROP DATABASE IF EXISTS \"{database}\" WITH (FORCE)");
        Directory.Delete(root, recursive: true);
    }
    private static async Task<object?> Sql(string connection, string sql)
    {
        await using var c = new NpgsqlConnection(connection); await c.OpenAsync(); await using var q = new NpgsqlCommand(sql, c); return await q.ExecuteScalarAsync();
    }
    private WebApplicationFactory<Program> Host() => new WebApplicationFactory<Program>().WithWebHostBuilder(b => b.UseEnvironment("Evaluation").UseSetting("Hosting:PrivateRoot", root));

    /// <summary>Fills every required column from the catalog, so the row matches the previous schema.</summary>
    private Task Insert(string table, string values) => Sql(Connection, $$"""
        DO $do$ DECLARE cols text; vals text; given jsonb := '{{values}}'; BEGIN
          SELECT string_agg(quote_ident(column_name), ','), string_agg(CASE WHEN given ? column_name THEN quote_literal(given->>column_name) || '::' || udt_name
            WHEN udt_name = 'uuid' THEN 'gen_random_uuid()' WHEN udt_name = 'bool' THEN 'false' WHEN udt_name IN ('int4','int8') THEN '0' WHEN udt_name = 'timestamptz' THEN 'now()'
            WHEN udt_name = 'date' THEN quote_literal('1992-01-01') || '::date' WHEN data_type = 'ARRAY' THEN quote_literal('{}') WHEN udt_name = 'jsonb' THEN quote_literal('{}') || '::jsonb' ELSE quote_literal('') END, ',')
          INTO cols, vals FROM information_schema.columns WHERE table_schema = 'public' AND table_name = '{{table}}' AND (is_nullable = 'NO' OR given ? column_name);
          EXECUTE format('INSERT INTO %I (%s) VALUES (%s)', '{{table}}', cols, vals); END $do$
        """);
    private async Task Seed()
    {
        var id = Guid.NewGuid();
        await Insert("AspNetUsers", JsonSerializer.Serialize(new { Id = id, UserName = "previous", NormalizedUserName = "PREVIOUS", Email = "previous@example.invalid", NormalizedEmail = "PREVIOUS@EXAMPLE.INVALID", EmailConfirmed = "true", Status = "active", Role = "member" }));
        await Insert("Profiles", JsonSerializer.Serialize(new { Id = id, Username = "previous", FirstName = "Synthetic", LastName = "Person" }));
        await Insert("Posts", JsonSerializer.Serialize(new { AuthorId = id, Body = "Visible before", Topic = "general" }));
        await Insert("Posts", JsonSerializer.Serialize(new { AuthorId = id, Body = "Withdrawn before", Topic = "general", Withdrawn = "true" }));
    }

    [Fact] public async Task Hosted_api_updates_an_existing_database_and_keeps_its_data()
    {
        await Seed();
        await using (var host = Host())
        {
            using var client = host.CreateClient(new() { BaseAddress = new Uri("https://localhost") });
            Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/health/ready")).StatusCode);
            var feed = await client.GetStringAsync("/api/v1/feed"); Assert.Contains("Visible before", feed); Assert.DoesNotContain("Withdrawn before", feed);
        }
        await using var db = Context(); Assert.Empty(await db.Database.GetPendingMigrationsAsync());
        Assert.Equal(1L, await Sql(Connection, "SELECT count(*) FROM \"Posts\" WHERE \"Withdrawn\" AND \"WithdrawnAt\" IS NOT NULL"));
        Assert.Equal(1L, await Sql(Connection, "SELECT count(*) FROM \"Posts\" WHERE NOT \"Withdrawn\" AND \"WithdrawnAt\" IS NULL"));
        Assert.Contains("updated to", Assert.Single(File.ReadAllLines(Journal)));
        await using var again = Host(); using var second = again.CreateClient(new() { BaseAddress = new Uri("https://localhost") });
        Assert.Equal(HttpStatusCode.OK, (await second.GetAsync("/health/ready")).StatusCode); Assert.Single(File.ReadAllLines(Journal));
    }
    [Fact] public async Task Simultaneous_starts_apply_each_migration_once()
    {
        // The Testing environment builds the real context but does not migrate by itself.
        await using var host = new WebApplicationFactory<Program>().WithWebHostBuilder(b => b.UseEnvironment("Testing").UseSetting("ConnectionStrings:BuzzUp", Connection));
        await Task.WhenAll(Enumerable.Range(0, 3).Select(async _ => {
            await using var scope = host.Services.CreateAsyncScope(); await DatabaseUpgrade.ApplyAsync(scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>(), NullLogger.Instance); }));
        await using var check = Context(); Assert.Equal(check.Database.GetMigrations(), await check.Database.GetAppliedMigrationsAsync());
    }
    [Fact] public async Task A_failed_update_stops_the_api_and_changes_nothing()
    {
        await Sql(Connection, "CREATE TABLE \"Reports\" (\"Unexpected\" int)");
        await using (var host = Host()) Assert.NotNull(Record.Exception(() => host.CreateClient()));
        await using var db = Context(); Assert.Equal(Previous, (await db.Database.GetAppliedMigrationsAsync()).Last());
        Assert.Equal(0L, await Sql(Connection, "SELECT count(*) FROM information_schema.columns WHERE table_name = 'Posts' AND column_name = 'WithdrawnAt'"));
        var journal = File.ReadAllText(Journal); Assert.Contains("FAILED 42P07", journal); Assert.DoesNotContain("Password", journal, StringComparison.OrdinalIgnoreCase);
    }
}
