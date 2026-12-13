using System.Net;
using System.Net.Http.Json;
using BuzzUp.Application;
using BuzzUp.Domain.Publishing;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace BuzzUp.Tests;
public sealed partial class ApiTests
{
    private static EditPostRequest Edit(PostView p, string body) => new(Guid.NewGuid(),p.Revision,body,p.Topic,Enum.Parse<PostAudience>(p.Audience),p.Media?.Select(m=>m.Id).ToArray(),p.AllowDownloads,p.IsReel,p.GifId);

    [Fact]
    public async Task Post_edit_keeps_identity_interactions_and_updates_tags_with_idempotent_retry()
    {
        var catalog=new TestGifCatalog();await using var app=factory.WithWebHostBuilder(b=>b.ConfigureServices(s=>{s.RemoveAll<IGifCatalog>();s.AddSingleton<IGifCatalog>(catalog);}));
        using var actor=app.CreateClient(new(){BaseAddress=new Uri("http://localhost"),HandleCookies=true});await Register(actor);
        var p=(await (await Write(actor,HttpMethod.Post,"/posts",Post("Original #oldtag"))).Content.ReadFromJsonAsync<PostView>())!;
        await Write(actor,HttpMethod.Put,$"/posts/{p.Id}/like",new{value=true});await Write(actor,HttpMethod.Put,$"/posts/{p.Id}/saved",new{value=true});
        await Write(actor,HttpMethod.Put,$"/posts/{p.Id}/repost",new{value=true});await Write(actor,HttpMethod.Post,$"/posts/{p.Id}/comments",new CreateComment(Guid.NewGuid(),"Persistent reply"));
        var request=Edit(p,"Revised #newtag") with{GifId="FixtureGif1"};
        var response=await Write(actor,HttpMethod.Put,$"/posts/{p.Id}",request);Assert.Equal(HttpStatusCode.OK,response.StatusCode);
        var edited=(await response.Content.ReadFromJsonAsync<PostView>())!;Assert.Equal(p.Id,edited.Id);Assert.Equal(p.CreatedAt,edited.CreatedAt);Assert.Equal(1,edited.Revision);Assert.NotNull(edited.UpdatedAt);
        Assert.Equal(1,edited.Likes);Assert.Equal(1,edited.Replies);Assert.Equal(1,edited.Reposts);Assert.True(edited.IsSaved);Assert.Equal("FixtureGif1",edited.GifId);
        catalog.Fail=true;Assert.Equal(HttpStatusCode.OK,(await Write(actor,HttpMethod.Put,$"/posts/{p.Id}",request)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict,(await Write(actor,HttpMethod.Put,$"/posts/{p.Id}",request with{Body="Altered retry"})).StatusCode);
        // Retaining a validated GIF does not require a healthy provider to edit text.
        var again=await Write(actor,HttpMethod.Put,$"/posts/{p.Id}",Edit(edited,"Edited during provider outage #newtag"));Assert.Equal(HttpStatusCode.OK,again.StatusCode);
        Assert.Empty((await actor.GetFromJsonAsync<FeedPage>("/api/v1/feed?query=%23oldtag"))!.Items);
        Assert.Single((await actor.GetFromJsonAsync<FeedPage>("/api/v1/feed?query=%23newtag"))!.Items);
        await using var scope=factory.Services.CreateAsyncScope();var db=scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>();
        Assert.Equal(2,await db.Outbox.CountAsync(e=>e.Type=="PostEdited.v1"));Assert.Equal(1,await db.Posts.CountAsync());
    }

    [Fact]
    public async Task Post_edit_media_and_audience_are_atomic_and_revoke_old_public_access()
    {
        var (author,_)=await Register(client);using var guest=NewClient();using var follower=NewClient();await Register(follower);
        var a=(await (await Upload(client,SyntheticPng())).Content.ReadFromJsonAsync<MediaView>())!;
        var b=(await (await Upload(client,SyntheticPng())).Content.ReadFromJsonAsync<MediaView>())!;
        var p=(await (await Write(client,HttpMethod.Post,"/posts",Post("Original image") with{MediaIds=[a.Id]})).Content.ReadFromJsonAsync<PostView>())!;
        var changed=await Write(client,HttpMethod.Put,$"/posts/{p.Id}",Edit(p,"Two images") with{MediaIds=[b.Id,a.Id],MediaDescriptions=[new(a.Id,"Updated accessible description")],AllowDownloads=true});
        Assert.Equal(HttpStatusCode.OK,changed.StatusCode);p=(await changed.Content.ReadFromJsonAsync<PostView>())!;
        Assert.Equal(new[]{b.Id,a.Id},p.Media!.Select(m=>m.Id));Assert.Equal("Updated accessible description",p.Media![1].Alt);
        Assert.Equal(HttpStatusCode.OK,(await guest.GetAsync(a.Url)).StatusCode);
        var other=(await (await Write(client,HttpMethod.Post,"/posts",Post("Another image") with{MediaIds=[(await (await Upload(client,SyntheticPng())).Content.ReadFromJsonAsync<MediaView>())!.Id]})).Content.ReadFromJsonAsync<PostView>())!;
        var invalid=await Write(client,HttpMethod.Put,$"/posts/{p.Id}",Edit(p,"Must roll back #rollback") with{MediaIds=[other.Media![0].Id],MediaDescriptions=[new(other.Media[0].Id,"Must roll back alt")]});
        Assert.Equal(HttpStatusCode.NotFound,invalid.StatusCode);
        var unchanged=(await client.GetFromJsonAsync<PostView>($"/api/v1/posts/{p.Id}"))!;Assert.Equal(p.Revision,unchanged.Revision);Assert.Equal(p.Body,unchanged.Body);
        Assert.Equal(other.Media[0].Alt,(await client.GetFromJsonAsync<PostView>($"/api/v1/posts/{other.Id}"))!.Media![0].Alt);
        Assert.Empty((await client.GetFromJsonAsync<FeedPage>("/api/v1/feed?query=%23rollback"))!.Items);
        var privateEdit=await Write(client,HttpMethod.Put,$"/posts/{p.Id}",Edit(p,"Only followers") with{Audience=PostAudience.Followers,MediaIds=[b.Id]});Assert.Equal(HttpStatusCode.OK,privateEdit.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound,(await guest.GetAsync($"/api/v1/posts/{p.Id}")).StatusCode);Assert.Equal(HttpStatusCode.NotFound,(await guest.GetAsync(b.Url)).StatusCode);Assert.Equal(HttpStatusCode.NotFound,(await guest.GetAsync(a.Url)).StatusCode);
        await Write(follower,HttpMethod.Put,$"/relationships/{author.Id}/follow",new{value=true});Assert.Equal(HttpStatusCode.OK,(await follower.GetAsync(b.Url)).StatusCode);Assert.Equal(HttpStatusCode.NotFound,(await follower.GetAsync(a.Url)).StatusCode);
    }

    [Fact]
    public async Task Post_edit_checks_ownership_csrf_consent_content_and_withdrawal()
    {
        var (author,_)=await Register(client);using var other=NewClient();await Register(other);using var guest=NewClient();
        var p=(await (await Write(client,HttpMethod.Post,"/posts",Post("Protected original"))).Content.ReadFromJsonAsync<PostView>())!;var request=Edit(p,"Protected edit");
        Assert.Equal(HttpStatusCode.Forbidden,(await Write(other,HttpMethod.Put,$"/posts/{p.Id}",request)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized,(await Write(guest,HttpMethod.Put,$"/posts/{p.Id}",request)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest,(await client.PutAsJsonAsync($"/api/v1/posts/{p.Id}",request)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest,(await Write(client,HttpMethod.Put,$"/posts/{p.Id}",request with{Body=""})).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest,(await Write(client,HttpMethod.Put,$"/posts/{p.Id}",request with{Body=new string('x',10001)})).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest,(await Write(client,HttpMethod.Put,$"/posts/{p.Id}",request with{IsReel=true})).StatusCode);
        var wrongPurpose=(await (await Upload(client,SyntheticPng(),"Comment")).Content.ReadFromJsonAsync<MediaView>())!;
        Assert.Equal(HttpStatusCode.NotFound,(await Write(client,HttpMethod.Put,$"/posts/{p.Id}",request with{MediaIds=[wrongPurpose.Id]})).StatusCode);
        var foreignMedia=(await (await Upload(other,SyntheticPng())).Content.ReadFromJsonAsync<MediaView>())!;
        Assert.Equal(HttpStatusCode.NotFound,(await Write(client,HttpMethod.Put,$"/posts/{p.Id}",request with{MediaIds=[foreignMedia.Id]})).StatusCode);
        await using(var scope=factory.Services.CreateAsyncScope())await scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>().AgreementReceipts.Where(r=>r.AccountId==author.Id).ExecuteDeleteAsync();
        Assert.Equal(HttpStatusCode.Conflict,(await Write(client,HttpMethod.Put,$"/posts/{p.Id}",request)).StatusCode);
        await Write(client,HttpMethod.Post,"/me/agreements",new{agreements=AcceptedAgreements(),locale="es"});await Write(client,HttpMethod.Delete,$"/posts/{p.Id}");
        Assert.Equal(HttpStatusCode.NotFound,(await Write(client,HttpMethod.Put,$"/posts/{p.Id}",request)).StatusCode);
    }

    [Fact]
    public async Task Post_edit_handles_concurrent_versions_and_identical_retries()
    {
        await Register(client);var p=(await (await Write(client,HttpMethod.Post,"/posts",Post("Concurrent original"))).Content.ReadFromJsonAsync<PostView>())!;
        var first=Edit(p,"First #first");var second=Edit(p,"Second #second");
        var results=await Task.WhenAll(Write(client,HttpMethod.Put,$"/posts/{p.Id}",first),Write(client,HttpMethod.Put,$"/posts/{p.Id}",second));
        Assert.Single(results,r=>r.StatusCode==HttpStatusCode.OK);Assert.Single(results,r=>r.StatusCode==HttpStatusCode.Conflict);
        p=(await client.GetFromJsonAsync<PostView>($"/api/v1/posts/{p.Id}"))!;Assert.Equal(1,p.Revision);
        var retry=Edit(p,"Identical #retry");results=await Task.WhenAll(Write(client,HttpMethod.Put,$"/posts/{p.Id}",retry),Write(client,HttpMethod.Put,$"/posts/{p.Id}",retry));
        Assert.All(results,r=>Assert.Equal(HttpStatusCode.OK,r.StatusCode));Assert.Equal(2,(await client.GetFromJsonAsync<PostView>($"/api/v1/posts/{p.Id}"))!.Revision);
        // An already loaded aggregate cannot overwrite a later withdrawal.
        await using var scope=factory.Services.CreateAsyncScope();var db=scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>();var stale=await db.Posts.SingleAsync(x=>x.Id==p.Id);
        await Write(client,HttpMethod.Delete,$"/posts/{p.Id}");stale.Edit(stale.AuthorId,Guid.NewGuid(),stale.Revision,"Stale write","general",PostAudience.Public,false,null,false,false,DateTimeOffset.UtcNow);
        await Assert.ThrowsAsync<DbUpdateConcurrencyException>(()=>db.SaveChangesAsync());
        Assert.Equal(HttpStatusCode.NotFound,(await client.GetAsync($"/api/v1/posts/{p.Id}")).StatusCode);
    }
    [Fact]
    public async Task Post_edit_retry_does_not_hide_a_later_download_permission_change()
    {
        await Register(client);
        var asset=(await (await Upload(client,SyntheticPng())).Content.ReadFromJsonAsync<MediaView>())!;
        var post=(await (await Write(client,HttpMethod.Post,"/posts",Post("Original") with { MediaIds=[asset.Id] })).Content.ReadFromJsonAsync<PostView>())!;
        var request=Edit(post,"Changed text");
        Assert.Equal(HttpStatusCode.OK,(await Write(client,HttpMethod.Put,$"/posts/{post.Id}",request)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent,(await Write(client,HttpMethod.Put,$"/posts/{post.Id}/downloads",new { value=true })).StatusCode);
        var retry=await Write(client,HttpMethod.Put,$"/posts/{post.Id}",request);
        Assert.Equal(HttpStatusCode.Conflict,retry.StatusCode);Assert.Contains("post_changed",await retry.Content.ReadAsStringAsync());
        var current=(await client.GetFromJsonAsync<PostView>($"/api/v1/posts/{post.Id}"))!;
        Assert.True(current.AllowDownloads);Assert.Equal(2,current.Revision);Assert.Equal("Changed text",current.Body);
    }

}

