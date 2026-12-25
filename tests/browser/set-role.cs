#:package Npgsql.EntityFrameworkCore.PostgreSQL
// Test helper: gives a role to an account of a temporary local database.
// Usage: dotnet run set-role.cs -- <database> <username> <role>
using Npgsql;
if (!args[0].StartsWith("buzzup_browser_")) throw new ArgumentException("Only temporary browser test databases are allowed.");
await using var c = new NpgsqlConnection($"Host=127.0.0.1;Port=54329;Database={args[0]};Username=buzzup;Password=buzzup_local_only");
await c.OpenAsync();
await using var q = new NpgsqlCommand("UPDATE \"AspNetUsers\" SET \"Role\" = $2 WHERE \"UserName\" = $1", c) { Parameters = { new() { Value = args[1] }, new() { Value = args[2] } } };
if (await q.ExecuteNonQueryAsync() != 1) throw new InvalidOperationException("Account not found.");
