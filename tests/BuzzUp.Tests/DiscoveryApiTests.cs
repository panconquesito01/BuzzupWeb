using System.Net;
using System.Net.Http.Json;
using BuzzUp.Application;
using BuzzUp.Domain.Discovery;
using BuzzUp.Domain.Publishing;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
namespace BuzzUp.Tests;
public sealed partial class ApiTests
{
    [Fact] public async Task Categories_and_hashtags_are_normalized_searchable_and_public_only()
    {
        await Register(client);
        var request=new CreatePostRequest(Guid.NewGuid(),"Hello #BuzzUp #BUZZUP #日本語 #arte"," Fotografía Digital ");
        var response=await Write(client,HttpMethod.Post,"/posts",request);Assert.Equal(HttpStatusCode.Created,response.StatusCode);
        var post=(await response.Content.ReadFromJsonAsync<PostView>())!;Assert.Equal("fotografía-digital",post.Topic);
        Assert.Equal(HttpStatusCode.Created,(await Write(client,HttpMethod.Post,"/posts",request)).StatusCode);
        await Write(client,HttpMethod.Post,"/posts",new CreatePostRequest(Guid.NewGuid(),"#secret_private","private-category",PostAudience.Followers));
        await Write(client,HttpMethod.Post,"/posts",new CreatePostRequest(Guid.NewGuid(),"#artistic","another-category"));
        using var guest=NewClient();var snapshot=(await guest.GetFromJsonAsync<DiscoverySnapshot>("/api/v1/discovery/trending"))!;
        Assert.DoesNotContain(snapshot.Categories,x=>x.Name=="private-category");Assert.DoesNotContain(snapshot.Hashtags,x=>x.Name=="secret_private");Assert.Equal(1,snapshot.Categories.Single(x=>x.Name==post.Topic).Posts);Assert.Equal(1,snapshot.Hashtags.Single(x=>x.Name=="buzzup").Posts);
        var exact=(await guest.GetFromJsonAsync<FeedPage>("/api/v1/feed?query=%23arte"))!;Assert.Equal(post.Id,Assert.Single(exact.Items).Id);
        var prefix=(await guest.GetFromJsonAsync<IReadOnlyList<TrendLabel>>("/api/v1/discovery/hashtags?query=bu"))!;Assert.Equal("buzzup",Assert.Single(prefix).Name);
        var categories=(await guest.GetFromJsonAsync<CategoryPage>("/api/v1/discovery/categories?query=fotog"))!;Assert.Equal(post.Topic,Assert.Single(categories.Items).Name);
        Assert.Equal(HttpStatusCode.BadRequest,(await Write(client,HttpMethod.Post,"/posts",new CreatePostRequest(Guid.NewGuid(),"Invalid","<script>"))).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest,(await Write(client,HttpMethod.Post,"/posts",new CreatePostRequest(Guid.NewGuid(),string.Join(" ",Enumerable.Range(0,21).Select(i=>"#tag"+i))))).StatusCode);
        Assert.Equal(HttpStatusCode.Created,(await Write(client,HttpMethod.Post,"/posts",new CreatePostRequest(Guid.NewGuid(),"Maximum category",new string('a',40)))).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest,(await Write(client,HttpMethod.Post,"/posts",new CreatePostRequest(Guid.NewGuid(),"Oversized category",new string('a',41)))).StatusCode);
        Assert.Equal(["buzzup","日本語"],ContentLabels.Hashtags("#BuzzUp #BUZZUP #日本語 x#skip"));
    }
    [Fact] public async Task Rankings_use_24_hours_distinct_authors_and_offer_a_paged_directory()
    {
        var first=await Register(client);using var second=NewClient();await Register(second);
        await using(var scope=factory.Services.CreateAsyncScope()){
            var db=scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>();var now=DateTimeOffset.UtcNow;
            db.Posts.AddRange(Enumerable.Range(0,4).Select(i=>BuzzUp.Domain.Publishing.Post.Create(first.Account.Id,Guid.NewGuid(),"One author","repeated",PostAudience.Public,ContentCategory.General,now)));
            foreach(var author in new[]{first.Account.Id,(await second.GetFromJsonAsync<MyAccount>("/api/v1/me"))!.Id})db.Posts.Add(BuzzUp.Domain.Publishing.Post.Create(author,Guid.NewGuid(),"Distinct","unique",PostAudience.Public,ContentCategory.General,now));
            db.Posts.Add(BuzzUp.Domain.Publishing.Post.Create(first.Account.Id,Guid.NewGuid(),"Old","old-category",PostAudience.Public,ContentCategory.General,now.AddHours(-25)));
            db.Posts.AddRange(Enumerable.Range(0,34).Select(i=>BuzzUp.Domain.Publishing.Post.Create(first.Account.Id,Guid.NewGuid(),"Directory","category-"+i,PostAudience.Public,ContentCategory.General,now)));
            await db.SaveChangesAsync();
        }
        using var guest=NewClient();var snapshot=(await guest.GetFromJsonAsync<DiscoverySnapshot>("/api/v1/discovery/trending"))!;Assert.Equal(10,snapshot.Categories.Count);Assert.Equal("unique",snapshot.Categories[0].Name);Assert.DoesNotContain(snapshot.Categories,x=>x.Name=="old-category");
        var page=(await guest.GetFromJsonAsync<CategoryPage>("/api/v1/discovery/categories"))!;Assert.Equal(30,page.Items.Count);Assert.NotNull(page.NextOffset);var next=(await guest.GetFromJsonAsync<CategoryPage>("/api/v1/discovery/categories?offset="+page.NextOffset))!;Assert.Empty(page.Items.Select(x=>x.Name).Intersect(next.Items.Select(x=>x.Name)));Assert.Contains(page.Items.Concat(next.Items),x=>x.Name=="old-category");
    }
    [Fact] public async Task Internal_gif_ranking_counts_public_usage_and_removes_withdrawn_sources()
    {
        var catalog=new TestGifCatalog();await using var app=factory.WithWebHostBuilder(b=>b.ConfigureServices(s=>{s.RemoveAll<IGifCatalog>();s.AddSingleton<IGifCatalog>(catalog);}));using var actor=app.CreateClient(new(){BaseAddress=new Uri("http://localhost"),HandleCookies=true});await Register(actor);
        var request=new CreatePostRequest(Guid.NewGuid(),"","memes",GifId:"FixtureGif1");var created=await Write(actor,HttpMethod.Post,"/posts",request);Assert.Equal(HttpStatusCode.Created,created.StatusCode);var post=(await created.Content.ReadFromJsonAsync<PostView>())!;Assert.Equal("FixtureGif1",post.GifId);
        catalog.Fail=true;Assert.Equal(HttpStatusCode.Created,(await Write(actor,HttpMethod.Post,"/posts",request)).StatusCode);catalog.Fail=false;
        await Write(actor,HttpMethod.Post,$"/posts/{post.Id}/comments",new CreateComment(Guid.NewGuid(),"",GifId:"FixtureGif1"));
        await Write(actor,HttpMethod.Post,"/posts",request with{RequestId=Guid.NewGuid(),Audience=PostAudience.Followers});
        using var guest=NewClient();var trend=(await guest.GetFromJsonAsync<DiscoverySnapshot>("/api/v1/discovery/trending"))!;var gif=Assert.Single(trend.Gifs);Assert.Equal(2,gif.Uses);Assert.Equal(1,gif.Authors);Assert.Equal("FixtureGif1",gif.Id);
        Assert.Equal(HttpStatusCode.NoContent,(await Write(actor,HttpMethod.Delete,$"/posts/{post.Id}")).StatusCode);
        Assert.Empty((await guest.GetFromJsonAsync<DiscoverySnapshot>("/api/v1/discovery/trending"))!.Gifs);
    }
    [Fact] public async Task Comment_permalink_resolves_later_pages_but_checks_post_and_audience()
    {
        var actor=await Register(client);var response=await Write(client,HttpMethod.Post,"/posts",new CreatePostRequest(Guid.NewGuid(),"Private thread",Audience:PostAudience.Followers));var post=(await response.Content.ReadFromJsonAsync<PostView>())!;BuzzUp.Domain.Publishing.Reply target;
        await using(var scope=factory.Services.CreateAsyncScope()) {var db=scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>();var now=DateTimeOffset.UtcNow;db.Replies.AddRange(Enumerable.Range(0,55).Select(i=>BuzzUp.Domain.Publishing.Reply.Create(post.Id,actor.Account.Id,"Earlier"+i,now.AddMinutes(-2))));target=BuzzUp.Domain.Publishing.Reply.Create(post.Id,actor.Account.Id,"Target",now);db.Replies.Add(target);await db.SaveChangesAsync();}
        var first=(await client.GetFromJsonAsync<CommentPage>($"/api/v1/posts/{post.Id}/comments"))!;Assert.DoesNotContain(first.Items,x=>x.Id==target.Id);Assert.Equal("Target",(await client.GetFromJsonAsync<CommentView>($"/api/v1/comments/{target.Id}?postId={post.Id}"))!.Body);
        using var guest=NewClient();Assert.False((await guest.GetAsync($"/api/v1/comments/{target.Id}?postId={post.Id}")).IsSuccessStatusCode);Assert.False((await client.GetAsync($"/api/v1/comments/{target.Id}?postId={Guid.NewGuid()}")).IsSuccessStatusCode);
    }
    [Fact] public async Task People_search_returns_public_profiles_without_hidden_identity()
    {
        var me=await Register(client);using var guest=NewClient();var result=(await guest.GetFromJsonAsync<IReadOnlyList<PublicProfile>>("/api/v1/discovery/people?query="+me.Account.Username))!;var p=Assert.Single(result);Assert.Equal(me.Account.Username,p.DisplayName);var json=await guest.GetStringAsync("/api/v1/discovery/people?query="+me.Account.Username);Assert.DoesNotContain(me.Registration.Email,json);Assert.DoesNotContain(me.Registration.FirstName,json);
    }
    [Fact] public async Task Discovery_migration_indexes_existing_hashtags_without_rewriting_posts()
    {
        await Register(client);var created=await Write(client,HttpMethod.Post,"/posts",new CreatePostRequest(Guid.NewGuid(),"Legacy #BuzzUp #日本語"));var post=(await created.Content.ReadFromJsonAsync<PostView>())!;
        await using var scope=factory.Services.CreateAsyncScope();var db=scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>();var migrator=db.GetService<IMigrator>();
        await migrator.MigrateAsync("20261213031219_ProfilePersonalizationAndAccountSecurity");await migrator.MigrateAsync();
        var tags=await db.PostTags.Where(t=>t.PostId==post.Id).Select(t=>t.Tag).ToListAsync();Assert.Contains("buzzup",tags);Assert.Contains("日本語",tags);Assert.Equal(post.Body,(await db.Posts.SingleAsync(p=>p.Id==post.Id)).Body);
    }
    [Theory][InlineData("pt")][InlineData("fr")][InlineData("de")][InlineData("ru")][InlineData("zh")][InlineData("ja")]
    public async Task New_interface_locales_can_be_saved_without_changing_private_fields(string locale)
    {
        var registered=await Register(client,locale:locale);Assert.Equal(locale,registered.Account.Details!.Locale);Assert.Equal(HttpStatusCode.NoContent,(await Write(client,HttpMethod.Put,"/me/profile",new{bio="",showRealName=false,details=new BuzzUp.Domain.Profiles.ProfileDetails(Locale:locale)})).StatusCode);Assert.Equal(locale,(await client.GetFromJsonAsync<MyAccount>("/api/v1/me"))!.Details!.Locale);
    }
}
