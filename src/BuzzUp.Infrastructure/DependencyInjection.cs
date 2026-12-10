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
            o.Password.RequiredLength = 15; o.Password.RequireDigit = false; o.Password.RequireUppercase = false;
            o.Password.RequireLowercase = false; o.Password.RequireNonAlphanumeric = false;
            o.User.RequireUniqueEmail = true; o.SignIn.RequireConfirmedEmail = true;
            o.Lockout.MaxFailedAccessAttempts = 5;
            o.Tokens.PasswordResetTokenProvider = "BuzzUpPasswordReset";
        }).AddEntityFrameworkStores<BuzzUpDbContext>().AddDefaultTokenProviders()
            .AddTokenProvider<PasswordResetTokenProvider>("BuzzUpPasswordReset");
        services.Configure<DataProtectionTokenProviderOptions>(o => o.TokenLifespan = TimeSpan.FromHours(24));
        services.AddScoped<IAccounts, AccountService>(); services.AddScoped<SocialStore>(); services.AddScoped<ISocialStore>(sp=>sp.GetRequiredService<SocialStore>());
        services.AddScoped<IMediaAssetStore,MediaAssetStore>(); services.AddScoped<IMediaFiles,LocalMediaFiles>(); services.AddScoped<MediaService>();
        services.AddHttpClient<IGifCatalog,GiphyCatalog>(client=>client.Timeout=TimeSpan.FromSeconds(8)).ConfigurePrimaryHttpMessageHandler(()=>new HttpClientHandler{AllowAutoRedirect=false}).RemoveAllLoggers();
        services.AddScoped<IProfileReader,ProfileReader>(); services.AddScoped<IConversationStore,ConversationStore>(); services.AddScoped<ConversationUseCases>();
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
