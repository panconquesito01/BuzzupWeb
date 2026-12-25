using BuzzUp.Domain.Profiles;
using BuzzUp.Domain.Media;
using BuzzUp.Domain.Moderation;
using BuzzUp.Domain.Legal;
using BuzzUp.Domain.Publishing;
using BuzzUp.Domain.Relationships;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace BuzzUp.Infrastructure.Persistence;

public sealed class Account : IdentityUser<Guid> { public bool AcceptedTerms { get; set; }
 public DateTimeOffset? CreatedAt{get;set;} public DateTimeOffset? UpdatedAt{get;set;} public DateTimeOffset? LastLoginAt{get;set;}
 public string Status{get;set;}="active";public string Role{get;set;}="member";public bool EmailNotifications{get;set;}=true;public bool InAppNotifications{get;set;}=true;public DateTimeOffset? DeletionRequestedAt{get;set;} }
public sealed class OutboxEntry
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public string Type { get; set; } = "";
    public string Payload { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; }
    public Guid? SubjectId { get; set; }
    public DateTimeOffset AvailableAt { get; set; }
    public DateTimeOffset? CompletedAt { get; set; }
    public int Attempts { get; set; }
}

public sealed class BuzzUpDbContext(DbContextOptions<BuzzUpDbContext> options)
    : IdentityDbContext<Account, IdentityRole<Guid>, Guid>(options)
{
    public DbSet<BuzzUp.Domain.Notifications.SocialNotification> Notifications => Set<BuzzUp.Domain.Notifications.SocialNotification>();
    public DbSet<MemberProfile> Profiles => Set<MemberProfile>();
    public DbSet<BuzzUp.Domain.Discovery.PostTag> PostTags => Set<BuzzUp.Domain.Discovery.PostTag>();
    public DbSet<Post> Posts => Set<Post>();
    public DbSet<Reply> Replies => Set<Reply>();
    public DbSet<PostLike> Likes => Set<PostLike>();
    public DbSet<SavedPost> Saves => Set<SavedPost>();
    public DbSet<Follow> Follows => Set<Follow>();
    public DbSet<OutboxEntry> Outbox => Set<OutboxEntry>();

    public DbSet<AgreementReceipt> AgreementReceipts => Set<AgreementReceipt>();
    public DbSet<MediaAsset> MediaAssets => Set<MediaAsset>();
    public DbSet<CommentAttachment> CommentAttachments => Set<CommentAttachment>();
    public DbSet<PostAttachment> PostAttachments => Set<PostAttachment>();
    public DbSet<Repost> Reposts => Set<Repost>();
    public DbSet<CommentLike> CommentLikes => Set<CommentLike>();
    public DbSet<AccountSession> Sessions => Set<AccountSession>();
    public DbSet<UsedAuthenticatorCode> UsedAuthenticatorCodes => Set<UsedAuthenticatorCode>();
    public DbSet<UsernameHold> UsernameHolds => Set<UsernameHold>();
    public DbSet<Report> Reports => Set<Report>();
    public DbSet<ModerationEntry> ModerationLog => Set<ModerationEntry>();
    public DbSet<AccountBlock> Blocks => Set<AccountBlock>();
    public DbSet<SiteSwitch> SiteSwitches => Set<SiteSwitch>();
    protected override void OnModelCreating(ModelBuilder b)
    {
        base.OnModelCreating(b);
        SecurityModel.Configure(b);
        b.Entity<BuzzUp.Domain.Notifications.SocialNotification>(e=>{
            e.HasKey(n=>n.Id);e.Property(n=>n.Kind).HasConversion<string>().HasMaxLength(32);
            e.HasIndex(n=>new{n.RecipientId,n.ActorId,n.Kind,n.EntityId}).IsUnique();
            e.HasIndex(n=>new{n.RecipientId,n.CreatedAt,n.Id});
            e.HasOne<MemberProfile>().WithMany().HasForeignKey(n=>n.RecipientId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne<MemberProfile>().WithMany().HasForeignKey(n=>n.ActorId).OnDelete(DeleteBehavior.Cascade);
        });
        b.Entity<BuzzUp.Domain.Discovery.PostTag>(e=>{e.HasKey(x=>new{x.PostId,x.Tag});e.Property(x=>x.Tag).HasMaxLength(50);e.HasIndex(x=>x.Tag);e.HasOne<Post>().WithMany().HasForeignKey(x=>x.PostId).OnDelete(DeleteBehavior.Cascade);});
        b.Entity<Post>().Property(x=>x.GifId).HasMaxLength(100);
        b.Entity<IdentityUserToken<Guid>>().Property(x=>x.Name).HasColumnType("text").Metadata.SetMaxLength(null);
        b.Entity<IdentityUserToken<Guid>>().Property(x=>x.LoginProvider).HasColumnType("text").Metadata.SetMaxLength(null);
        b.Entity<IdentityUserLogin<Guid>>().Property(x=>x.LoginProvider).HasColumnType("text").Metadata.SetMaxLength(null);
        b.Entity<IdentityUserLogin<Guid>>().Property(x=>x.ProviderKey).HasColumnType("text").Metadata.SetMaxLength(null);
        b.Entity<Account>().Property(x=>x.PhoneNumber).HasColumnType("text").Metadata.SetMaxLength(null);
        b.Entity<Account>().Property(a=>a.Status).HasMaxLength(20).HasDefaultValue("active");
        b.Entity<Account>().Property(a=>a.Role).HasMaxLength(20).HasDefaultValue("member");
        b.Entity<Account>().Property(a=>a.EmailNotifications).HasDefaultValue(true);
        b.Entity<Account>().Property(a=>a.InAppNotifications).HasDefaultValue(true);
        b.Entity<Account>().HasIndex(x => x.NormalizedEmail).IsUnique();
        b.Entity<MemberProfile>(e =>
        {
            e.ToTable("Profiles"); e.HasKey(x => x.Id); e.HasIndex(x => x.Username).IsUnique();
            e.Property(x => x.Username).HasMaxLength(24); e.Property(x => x.FirstName).HasMaxLength(240);
            e.Property(x => x.LastName).HasMaxLength(240); e.Property(x => x.Bio).HasMaxLength(1120);
            e.Property(x=>x.Revision).IsConcurrencyToken();e.Property(x=>x.PreferredLocale).HasDefaultValue("es");
            foreach(var property in new[]{"Gender","Pronouns","Country","City","Website","SecondaryPhone","PreferredLocale"})e.Property<string>(property).HasMaxLength(property=="Website"?300:80);
            e.Property(x=>x.Interests).HasColumnType("text[]");
            e.Ignore(x => x.DisplayName); e.HasOne<Account>().WithOne().HasForeignKey<MemberProfile>(x => x.Id);
        });
        b.Entity<Post>(e =>
        {
            e.Property(x => x.Title).HasMaxLength(200);
            e.Property(x => x.Revision).IsConcurrencyToken();
            e.HasKey(x => x.Id); e.HasIndex(x => new { x.AuthorId, x.RequestId }).IsUnique();
            e.HasIndex(x => new { x.CreatedAt, x.Id }); e.Property(x => x.Topic).HasMaxLength(40);e.Property(x=>x.ProfileChange).HasMaxLength(20);
            e.HasOne<MemberProfile>().WithMany().HasForeignKey(x => x.AuthorId).OnDelete(DeleteBehavior.Restrict);
        });
        b.Entity<Reply>(e =>
        {
            e.HasKey(x => x.Id); e.HasIndex(x => new { x.PostId, x.CreatedAt });
            e.HasOne<Post>().WithMany().HasForeignKey(x => x.PostId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne<MemberProfile>().WithMany().HasForeignKey(x => x.AuthorId).OnDelete(DeleteBehavior.Restrict);
        });
        b.Entity<PostLike>().HasKey(x => new { x.PostId, x.AccountId });
        b.Entity<PostLike>().HasOne<Post>().WithMany().HasForeignKey(x => x.PostId);
        b.Entity<PostLike>().HasOne<MemberProfile>().WithMany().HasForeignKey(x => x.AccountId).OnDelete(DeleteBehavior.Restrict);
        b.Entity<SavedPost>().HasKey(x => new { x.PostId, x.AccountId });
        b.Entity<SavedPost>().HasOne<Post>().WithMany().HasForeignKey(x => x.PostId);
        b.Entity<SavedPost>().HasOne<MemberProfile>().WithMany().HasForeignKey(x => x.AccountId).OnDelete(DeleteBehavior.Restrict);
        b.Entity<Follow>().HasKey(x => new { x.FollowerId, x.FolloweeId });
        b.Entity<Follow>().HasOne<MemberProfile>().WithMany().HasForeignKey(x => x.FollowerId).OnDelete(DeleteBehavior.Restrict);
        b.Entity<Follow>().HasOne<MemberProfile>().WithMany().HasForeignKey(x => x.FolloweeId).OnDelete(DeleteBehavior.Restrict);
        b.Entity<MediaAsset>(e => { e.HasKey(x=>x.Id); e.Property(x=>x.Alt).HasMaxLength(500); e.HasOne<MemberProfile>().WithMany().HasForeignKey(x=>x.OwnerId).OnDelete(DeleteBehavior.Restrict); });
        b.Entity<PostAttachment>(e => { e.HasKey(x=>new{x.PostId,x.MediaId}); e.HasIndex(x=>x.MediaId).IsUnique(); e.HasOne<Post>().WithMany().HasForeignKey(x=>x.PostId); e.HasOne<MediaAsset>().WithMany().HasForeignKey(x=>x.MediaId).OnDelete(DeleteBehavior.Restrict); });
        b.Entity<CommentAttachment>(e=>{e.HasKey(x=>new{x.CommentId,x.MediaId});e.HasIndex(x=>x.MediaId).IsUnique();e.HasOne<Reply>().WithMany().HasForeignKey(x=>x.CommentId);e.HasOne<MediaAsset>().WithMany().HasForeignKey(x=>x.MediaId).OnDelete(DeleteBehavior.Restrict);});
        b.Entity<Repost>(e=>{e.HasKey(x=>new{x.AccountId,x.PostId});e.HasOne<Post>().WithMany().HasForeignKey(x=>x.PostId);e.HasOne<MemberProfile>().WithMany().HasForeignKey(x=>x.AccountId).OnDelete(DeleteBehavior.Restrict);});
        b.Entity<CommentLike>(e=>{e.HasKey(x=>new{x.CommentId,x.AccountId});e.HasOne<Reply>().WithMany().HasForeignKey(x=>x.CommentId);e.HasOne<MemberProfile>().WithMany().HasForeignKey(x=>x.AccountId).OnDelete(DeleteBehavior.Restrict);});
        b.Entity<Reply>().Property(x=>x.GifId).HasMaxLength(100);
        b.Entity<Reply>().Property(x=>x.Revision).IsConcurrencyToken();
        b.Entity<Reply>().HasIndex(x=>new{x.AuthorId,x.RequestId}).IsUnique();
        b.Entity<AgreementReceipt>(e=>{e.HasKey(x=>x.Id);e.HasIndex(x=>new{x.AccountId,x.Version,x.ContentHash}).IsUnique();e.HasOne<MemberProfile>().WithMany().HasForeignKey(x=>x.AccountId).OnDelete(DeleteBehavior.Restrict);});
        b.Entity<OutboxEntry>().HasKey(x => x.Id);
        b.Entity<OutboxEntry>().HasIndex(x => new { x.Type, x.CompletedAt, x.AvailableAt });
        b.Entity<OutboxEntry>().HasIndex(x => new { x.SubjectId, x.Type, x.CreatedAt });
    }
}
