using System.Net;
using System.Net.Http.Json;
using BuzzUp.Application;
using BuzzUp.Domain.Common;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace BuzzUp.Tests;
public sealed partial class ApiTests
{
    private sealed class TestGifCatalog:IGifCatalog
    {
        public int Calls;public bool Fail;
        public GifCatalogConfiguration Configuration=>new(true,"giphy","synthetic-client-key","pg");
        public Task ValidateAsync(string id,CancellationToken ct){Calls++;if(Fail)throw new RuleViolation("gif_service_unavailable");if(id!="FixtureGif1")throw new RuleViolation("gif_unavailable");return Task.CompletedTask;}
    }
    [Fact]
    public async Task Catalog_gif_comment_is_persistent_idempotent_and_removed_without_storing_urls()
    {
        var catalog=new TestGifCatalog();
        await using var app=factory.WithWebHostBuilder(b=>b.ConfigureServices(services=>{services.RemoveAll<IGifCatalog>();services.AddSingleton<IGifCatalog>(catalog);}));
        using var actor=app.CreateClient(new(){BaseAddress=new Uri("http://localhost"),HandleCookies=true});await Register(actor);
        var created=await Write(actor,HttpMethod.Post,"/posts",Post("Synthetic catalog thread"));var post=(await created.Content.ReadFromJsonAsync<PostView>())!;
        var request=new CreateComment(Guid.NewGuid(),"",GifId:"FixtureGif1");
        Assert.Equal(HttpStatusCode.NoContent,(await Write(actor,HttpMethod.Post,$"/posts/{post.Id}/comments",request)).StatusCode);Assert.Equal(1,catalog.Calls);
        catalog.Fail=true;Assert.Equal(HttpStatusCode.NoContent,(await Write(actor,HttpMethod.Post,$"/posts/{post.Id}/comments",request)).StatusCode);Assert.Equal(1,catalog.Calls);
        Assert.Equal(HttpStatusCode.Conflict,(await Write(actor,HttpMethod.Post,$"/posts/{post.Id}/comments",request with{Body="Different retry"})).StatusCode);
        using var guest=NewClient();var page=(await guest.GetFromJsonAsync<CommentPage>($"/api/v1/posts/{post.Id}/comments"))!;var comment=Assert.Single(page.Items);Assert.Equal("FixtureGif1",comment.GifId);Assert.Empty(comment.Media!);
        Assert.Equal(HttpStatusCode.ServiceUnavailable,(await Write(actor,HttpMethod.Post,$"/posts/{post.Id}/comments",request with{RequestId=Guid.NewGuid()})).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent,(await Write(actor,HttpMethod.Delete,$"/comments/{comment.Id}")).StatusCode);
        var deleted=Assert.Single((await guest.GetFromJsonAsync<CommentPage>($"/api/v1/posts/{post.Id}/comments"))!.Items);Assert.True(deleted.Removed);Assert.Null(deleted.GifId);
    }
}
