using BuzzUp.Domain.Common;
using BuzzUp.Domain.Profiles;
using BuzzUp.Domain.Publishing;

namespace BuzzUp.Tests;

public sealed class DomainTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 8, 12, 0, 0, TimeSpan.Zero);
    [Fact] public void Real_names_are_hidden_until_explicitly_shared()
    {
        var p = MemberProfile.Create(Guid.NewGuid(), "test.user", "Private", "Person", new(1995, 1, 1), Now);
        Assert.False(p.ShowRealName); Assert.Equal("test.user", p.DisplayName);
        p.Update("Hello", true); Assert.Equal("Private Person", p.DisplayName);
        p.Update("Hello", false); Assert.Equal("test.user", p.DisplayName);
    }
    [Fact] public void A_minor_cannot_create_an_adult_account() => Assert.Throws<RuleViolation>(() =>
        MemberProfile.Create(Guid.NewGuid(), "test.user", "A", "B", new(2010, 1, 1), Now));
    [Theory] [InlineData("admin")] [InlineData("a")] [InlineData("invalid name")]
    public void Reserved_or_invalid_usernames_are_rejected(string username) => Assert.Throws<RuleViolation>(() =>
        MemberProfile.Create(Guid.NewGuid(), username, "A", "B", new(1995, 1, 1), Now));
    [Fact] public void Restricted_content_is_not_enabled_by_an_unverified_label() => Assert.Equal("restricted_content_not_enabled",
        Assert.Throws<RuleViolation>(() => Post.Create(Guid.NewGuid(), Guid.NewGuid(), "Synthetic test", "general", PostAudience.Public, ContentCategory.Explicit, Now)).Code);
    [Fact] public void A_non_owner_cannot_withdraw_a_post()
    {
        var p = Post.Create(Guid.NewGuid(), Guid.NewGuid(), "Test", "general", PostAudience.Public, ContentCategory.General, Now);
        Assert.Throws<RuleViolation>(() => p.Withdraw(Guid.NewGuid(), DateTimeOffset.UtcNow)); Assert.False(p.Withdrawn);
    }
    [Fact] public void Domain_has_no_framework_or_persistence_dependencies() =>
        Assert.DoesNotContain(typeof(Post).Assembly.GetReferencedAssemblies(), x => x.Name!.Contains("EntityFramework") || x.Name.Contains("AspNetCore") || x.Name.Contains("Npgsql"));
}
