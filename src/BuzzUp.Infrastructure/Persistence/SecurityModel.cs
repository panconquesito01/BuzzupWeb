using BuzzUp.Domain.Media;
using BuzzUp.Domain.Moderation;
using BuzzUp.Domain.Publishing;
using Microsoft.EntityFrameworkCore;
namespace BuzzUp.Infrastructure.Persistence;

public static class AccountStatus
{
    public const string Active = "active", Suspended = "suspended", DeletionPending = "deletion_pending", Deleted = "deleted";
}
/// <summary>Server-side record of a signed-in browser. Without it, its cookie is worthless.</summary>
public sealed record AccountSession(Guid Id, Guid AccountId, DateTimeOffset CreatedAt);
public sealed record UsedAuthenticatorCode(Guid AccountId, string Code, DateTimeOffset UsedAt);
/// <summary>Keeps a username taken when someone registers with an existing email, so both answers look the same.</summary>
public sealed record UsernameHold(string Username, DateTimeOffset ExpiresAt);

internal static class SecurityModel
{
    public static void Configure(ModelBuilder b)
    {
        b.Entity<AccountSession>(e => { e.ToTable("AccountSessions"); e.HasKey(x => x.Id); e.HasIndex(x => x.AccountId); e.HasIndex(x => x.CreatedAt);
            e.HasOne<Account>().WithMany().HasForeignKey(x => x.AccountId).OnDelete(DeleteBehavior.Cascade); });
        b.Entity<UsedAuthenticatorCode>(e => { e.HasKey(x => new { x.AccountId, x.Code }); e.Property(x => x.Code).HasMaxLength(12);
            e.HasOne<Account>().WithMany().HasForeignKey(x => x.AccountId).OnDelete(DeleteBehavior.Cascade); });
        b.Entity<UsernameHold>(e => { e.HasKey(x => x.Username); e.Property(x => x.Username).HasMaxLength(24); });
        b.Entity<AccountBlock>(e => { e.ToTable("AccountBlocks"); e.HasKey(x => new { x.BlockerId, x.BlockedId }); e.HasIndex(x => x.BlockedId);
            e.HasOne<Account>().WithMany().HasForeignKey(x => x.BlockerId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne<Account>().WithMany().HasForeignKey(x => x.BlockedId).OnDelete(DeleteBehavior.Cascade); });
        b.Entity<Report>(e => { e.HasKey(x => x.Id); e.Property(x => x.TargetKind).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.Reason).HasConversion<string>().HasMaxLength(30); e.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.Details).HasMaxLength(4000);
            // One open report per person and target; a new one is possible after it is resolved.
            e.HasIndex(x => new { x.ReporterId, x.TargetKind, x.TargetId }).IsUnique().HasFilter("\"Status\" = 'Open'");
            e.HasIndex(x => new { x.Status, x.CreatedAt, x.Id }); e.HasIndex(x => new { x.TargetKind, x.TargetId }); });
        b.Entity<ModerationEntry>(e => { e.ToTable("ModerationLog"); e.HasKey(x => x.Id); e.Property(x => x.Action).HasMaxLength(40);
            e.Property(x => x.TargetKind).HasConversion<string>().HasMaxLength(20); e.Property(x => x.Note).HasMaxLength(4000); e.HasIndex(x => x.CreatedAt); });
        b.Entity<SiteSwitch>(e => { e.HasKey(x => x.Name); e.Property(x => x.Name).HasMaxLength(40); });
        b.Entity<MediaAsset>().HasIndex(x => new { x.OwnerId, x.CreatedAt });
        b.Entity<MediaAsset>().HasIndex(x => x.StorageKey);
        b.Entity<Post>().HasIndex(x => new { x.AuthorId, x.CreatedAt });
    }
}
