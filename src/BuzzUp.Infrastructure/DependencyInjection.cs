using BuzzUp.Application;
using BuzzUp.Infrastructure.Identity;
using BuzzUp.Infrastructure.Gifs;
using BuzzUp.Infrastructure.Legal;
using BuzzUp.Infrastructure.Media;
using BuzzUp.Infrastructure.Profiles;
using BuzzUp.Infrastructure.Conversations;
using BuzzUp.Infrastructure.Email;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace BuzzUp.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration config)
    {
        services.AddDbContext<BuzzUpDbContext>(o => o.UseNpgsql(config.GetConnectionString("BuzzUp")
            ?? throw new InvalidOperationException("ConnectionStrings:BuzzUp is required.")));
        services.AddIdentity<Account, IdentityRole<Guid>>(o =>
        {
            o.Stores.SchemaVersion=IdentitySchemaVersions.Version3;
            o.Password.RequiredLength = 15; o.Password.RequireDigit = false; o.Password.RequireUppercase = false;
            o.Password.RequireLowercase = false; o.Password.RequireNonAlphanumeric = false;
            o.User.RequireUniqueEmail = true; o.SignIn.RequireConfirmedEmail = true;
            o.Lockout.MaxFailedAccessAttempts = 100; // Short-term limits live in SignInProtection.
            o.Tokens.PasswordResetTokenProvider = "BuzzUpPasswordReset";
        }).AddEntityFrameworkStores<BuzzUpDbContext>().AddDefaultTokenProviders()
            .AddTokenProvider<PasswordResetTokenProvider>("BuzzUpPasswordReset");
        services.AddMemoryCache(); services.AddHttpContextAccessor();
        services.AddScoped<AccountSignInManager>(); services.AddScoped<SignInManager<Account>>(sp => sp.GetRequiredService<AccountSignInManager>());
        services.AddScoped<AccountSessions>(); services.AddSingleton<FailureThrottle>(); services.AddScoped<SignInProtection>();
        services.AddScoped<Visibility>(); services.AddScoped<MailQuota>();
        services.AddSingleton<UploadGate>(); services.AddSingleton<IUploadGate>(sp => sp.GetRequiredService<UploadGate>());
        services.AddSingleton(config.GetSection("Usage").Get<UsageLimits>() ?? new UsageLimits());
        services.AddScoped<ISafety, BuzzUp.Infrastructure.Moderation.SafetyStore>(); services.AddScoped<IModeration, BuzzUp.Infrastructure.Moderation.ModerationStore>();
        services.AddScoped<BuzzUp.Infrastructure.Maintenance.MaintenanceService>();
        var webOrigin=config["Security:WebOrigin"]??config["Web:Origin"]??"http://localhost:3000";
        var origin=new Uri(webOrigin);if(origin.Scheme!="https"&&origin.Host!="localhost")throw new InvalidOperationException("Security:WebOrigin must use HTTPS, except localhost.");
        services.Configure<IdentityPasskeyOptions>(o=>{o.ServerDomain=origin.Host;o.UserVerificationRequirement="required";o.ResidentKeyRequirement="required";o.AuthenticatorTimeout=TimeSpan.FromMinutes(2);o.ValidateOrigin=context=>ValueTask.FromResult(!context.CrossOrigin&&context.Origin==origin.GetLeftPart(UriPartial.Authority));});
        services.AddScoped<IdentitySecurityService>();services.AddScoped<IAccountSecurity>(sp=>sp.GetRequiredService<IdentitySecurityService>());services.AddScoped<IPasskeyAccounts,PasskeySecurityService>();
        services.Configure<DataProtectionTokenProviderOptions>(o => o.TokenLifespan = TimeSpan.FromHours(24));
        services.AddScoped<IAccounts, AccountService>(); services.AddScoped<SocialStore>(); services.AddScoped<ISocialStore>(sp=>sp.GetRequiredService<SocialStore>());
        services.AddScoped<IMediaAssetStore,MediaAssetStore>(); services.AddScoped<IMediaFiles,LocalMediaFiles>(); services.AddScoped<MediaService>();
        services.AddHttpClient<IGifCatalog,GiphyCatalog>(client=>client.Timeout=TimeSpan.FromSeconds(8)).ConfigurePrimaryHttpMessageHandler(()=>new HttpClientHandler{AllowAutoRedirect=false}).RemoveAllLoggers();
        services.AddScoped<IProfileReader,ProfileReader>(); services.AddScoped<IConversationStore,ConversationStore>(); services.AddScoped<ConversationUseCases>();
        services.AddScoped<BuzzUp.Infrastructure.Discovery.DiscoveryReader>(); services.AddScoped<IDiscoveryReader,BuzzUp.Infrastructure.Discovery.CachedDiscoveryReader>();
        services.AddScoped<IPostEditor, BuzzUp.Infrastructure.Publishing.PostEditor>();
        services.AddScoped<BuzzUp.Infrastructure.Notifications.SocialNotificationWriter>();
        services.AddSingleton<BuzzUp.Infrastructure.Notifications.NotificationEventBroker>();
        services.AddSingleton<INotificationEvents>(sp=>sp.GetRequiredService<BuzzUp.Infrastructure.Notifications.NotificationEventBroker>());
        services.AddScoped<INotificationStreamSession,BuzzUp.Infrastructure.Notifications.NotificationStreamSession>();
        services.AddHostedService<BuzzUp.Infrastructure.Notifications.PostgresNotificationListener>();
        services.AddScoped<INotificationStore,BuzzUp.Infrastructure.Notifications.NotificationStore>();
        services.AddScoped<EditPostUseCase>();
        services.AddScoped<PostUseCases>(); services.AddScoped<ProfileUseCases>(); services.AddSingleton<IClock, SystemClock>();
        services.AddScoped<AccountUseCases>();
        services.AddScoped<IPasswordRecovery, PasswordRecoveryService>();
        services.Configure<SecurityStampValidatorOptions>(o => o.ValidationInterval = TimeSpan.Zero);
        services.AddSingleton<ILegalPolicy,LegalPolicy>();services.AddScoped<IAgreementStore,AgreementStore>();
        services.AddConfirmationEmail(config);
        return services;
    }
    private sealed class SystemClock : IClock { public DateTimeOffset UtcNow => DateTimeOffset.UtcNow; }
}
