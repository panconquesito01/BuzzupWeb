using System.Net;
using System.Net.Http.Json;
using BuzzUp.Application;
using BuzzUp.Domain.Profiles;
using BuzzUp.Domain.Relationships;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace BuzzUp.Tests;
public sealed partial class ApiTests
{
    [Fact]
    public async Task Relationship_search_filters_before_paging_and_never_matches_hidden_identity()
    {
        var (owner, _) = await Register(client);
        var ids = new List<Guid>();
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>();
            for (var i = 0; i < 25; i++)
            {
                var id = Guid.CreateVersion7(); ids.Add(id);
                var username = i < 22 ? $"member{i:D2}" : i == 22 ? "zz_visible" : i == 23 ? "zz_hidden" : "zz_outside";
                db.Users.Add(new Account { Id = id, UserName = username, NormalizedUserName = username.ToUpperInvariant(), Email = username + "@example.invalid", EmailConfirmed = true });
                var p = MemberProfile.Create(id, username, i == 22 ? "Lucía" : "Secreto", i == 22 ? "Estelar" : "Violeta", new(1992, 1, 1), DateTimeOffset.UtcNow);
                p.Update("Synthetic public bio", i == 22); db.Profiles.Add(p);
                if (i < 24) db.Follows.Add(Follow.Create(id, owner.Id));
                if (i >= 22 && i < 24) db.Follows.Add(Follow.Create(owner.Id, id));
            }
            await db.SaveChangesAsync();
        }
        using var guest = NewClient();
        async Task<PeoplePage> Read(string kind, string query = "", int offset = 0) =>
            (await guest.GetFromJsonAsync<PeoplePage>($"/api/v1/profiles/{owner.Username}/people?kind={kind}&offset={offset}&query={Uri.EscapeDataString(query)}"))!;
        var first = await Read("followers"); Assert.Equal(20, first.Items.Count); Assert.Equal(20, first.NextOffset); Assert.DoesNotContain(first.Items, p => p.Id == ids[22]);
        var last = await Read("followers", offset: 20); Assert.Equal(4, last.Items.Count); Assert.Null(last.NextOffset);
        var publicName = await Read("followers", " LUCÍA ESTELAR "); Assert.Equal(ids[22], Assert.Single(publicName.Items).Id); Assert.Null(publicName.NextOffset);
        Assert.Equal(ids[23], Assert.Single((await Read("followers", "@ZZ_HIDDEN")).Items).Id);
        Assert.Empty((await Read("followers", "Secreto")).Items); Assert.Empty((await Read("following", "Violeta")).Items);
        Assert.Empty((await Read("followers", "zz_outside")).Items); Assert.Empty((await Read("following", "member00")).Items);
        Assert.Equal(2, (await Read("following")).Items.Count);
        var matches = await Read("followers", "member"); Assert.Equal(20, matches.Items.Count); Assert.Equal(20, matches.NextOffset); Assert.Equal(2, (await Read("followers", "member", 20)).Items.Count);
        Assert.Empty((await Read("followers", "%")).Items);
        var json = await guest.GetStringAsync($"/api/v1/profiles/{owner.Username}/people?kind=followers&query=zz_hidden");
        Assert.DoesNotContain("Secreto", json); Assert.DoesNotContain("Violeta", json); Assert.DoesNotContain("example.invalid", json);
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>();
            (await db.Profiles.SingleAsync(p => p.Id == ids[22])).Update("Synthetic public bio", false); await db.SaveChangesAsync();
        }
        Assert.Empty((await Read("followers", "Lucía")).Items);
        var ownerSearch = await client.GetFromJsonAsync<PeoplePage>($"/api/v1/profiles/{owner.Username}/people?kind=followers&query=Secreto");
        Assert.Empty(ownerSearch!.Items);
    }

    [Fact]
    public async Task Relationship_search_rejects_invalid_parameters_and_keeps_optional_query_compatible()
    {
        var (owner, _) = await Register(client);
        var path = $"/api/v1/profiles/{owner.Username}/people?";
        foreach (var query in new[] { "kind=followers&query=" + new string('x', 101), "kind=followers&offset=-1", "kind=followers&offset=100001", "kind=unknown" })
        {
            var response = await client.GetAsync(path + query); Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode); Assert.Contains("query_invalid", await response.Content.ReadAsStringAsync());
        }
        Assert.Empty((await client.GetFromJsonAsync<PeoplePage>(path + "kind=followers"))!.Items);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync("/api/v1/profiles/missing_profile/people?kind=followers&query=name")).StatusCode);
    }
}
