using System.Net;
using System.Net.Http.Json;
using BuzzUp.Application;
using BuzzUp.Domain.Publishing;
namespace BuzzUp.Tests;
public sealed partial class ApiTests
{
    private static async Task<NotificationPage> Alerts(HttpClient c,string query="") => (await c.GetFromJsonAsync<NotificationPage>("/api/v1/me/notifications"+query))!;
    [Fact]
    public async Task Notifications_are_atomic_idempotent_private_and_owned()
    {
        var (owner,_) = await Register(client); using var actor=NewClient(); var (person,_) = await Register(actor); using var third=NewClient(); await Register(third);
        var p=(await (await Write(client,HttpMethod.Post,"/posts",Post("Notification fixture"))).Content.ReadFromJsonAsync<PostView>())!;
        await Task.WhenAll(Enumerable.Range(0,3).Select(_=>Write(actor,HttpMethod.Put,$"/posts/{p.Id}/like",new{value=true})));
        await Task.WhenAll(Enumerable.Range(0,3).Select(_=>Write(actor,HttpMethod.Put,$"/relationships/{owner.Id}/follow",new{value=true})));
        await Write(actor,HttpMethod.Put,$"/posts/{p.Id}/repost",new{value=true});
        var comment=new CreateComment(Guid.NewGuid(),"A synthetic comment");await Write(actor,HttpMethod.Post,$"/posts/{p.Id}/comments",comment);await Write(actor,HttpMethod.Post,$"/posts/{p.Id}/comments",comment);
        var first=(await client.GetFromJsonAsync<CommentPage>($"/api/v1/posts/{p.Id}/comments"))!.Items.Single();
        await Write(third,HttpMethod.Post,$"/posts/{p.Id}/comments",new CreateComment(Guid.NewGuid(),"A synthetic reply",first.Id));
        await Write(third,HttpMethod.Put,$"/comments/{first.Id}/like",new{value=true});await Write(third,HttpMethod.Put,$"/comments/{first.Id}/like",new{value=true});
        await Write(client,HttpMethod.Put,$"/posts/{p.Id}/like",new{value=true});
        var page=await Alerts(client);Assert.Equal(5,page.Items.Count);Assert.Equal(5,page.UnreadCount);Assert.All(page.Items,n=>Assert.NotEqual(owner.Id,n.ActorId));
        Assert.Single(page.Items,n=>n.Kind=="PostLike");Assert.Single(page.Items,n=>n.Kind=="Follow");Assert.Single(page.Items,n=>n.Kind=="Repost");
        var json=await client.GetStringAsync("/api/v1/me/notifications");Assert.DoesNotContain("PrivateFirst",json);Assert.DoesNotContain("example.invalid",json);Assert.Contains(person.Username,json);
        var mine=await Alerts(actor);Assert.Contains(mine.Items,n=>n.Kind=="Reply");Assert.Single(mine.Items,n=>n.Kind=="CommentLike");
        var target=page.Items[0].Id;
        Assert.Equal(HttpStatusCode.NotFound,(await Write(actor,HttpMethod.Put,$"/me/notifications/{target}/read")).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent,(await Write(client,HttpMethod.Put,$"/me/notifications/{target}/read")).StatusCode);await Write(client,HttpMethod.Put,$"/me/notifications/{target}/read");Assert.Equal(4,(await Alerts(client)).UnreadCount);
        await Write(client,HttpMethod.Put,"/me/notifications/read-all");await Write(client,HttpMethod.Put,"/me/notifications/read-all");Assert.Equal(0,(await Alerts(client)).UnreadCount);Assert.All((await Alerts(client)).Items,n=>Assert.True(n.IsRead));
        using var guest=NewClient();Assert.Equal(HttpStatusCode.Unauthorized,(await guest.GetAsync("/api/v1/me/notifications")).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest,(await client.PutAsync($"/api/v1/me/notifications/{target}/read",null)).StatusCode);
    }
    [Fact]
    public async Task Notifications_recheck_current_audience_relations_removed_comments_and_public_names()
    {
        var (owner,_)=await Register(client);using var a=NewClient();var (follower,_)=await Register(a);using var b=NewClient();await Register(b);
        await Write(a,HttpMethod.Put,$"/relationships/{owner.Id}/follow",new{value=true});await Write(b,HttpMethod.Put,$"/relationships/{owner.Id}/follow",new{value=true});
        var p=(await (await Write(client,HttpMethod.Post,"/posts",Post("Followers discussion",PostAudience.Followers))).Content.ReadFromJsonAsync<PostView>())!;
        await Write(a,HttpMethod.Post,$"/posts/{p.Id}/comments",new CreateComment(Guid.NewGuid(),"Parent"));var parent=(await client.GetFromJsonAsync<CommentPage>($"/api/v1/posts/{p.Id}/comments"))!.Items.Single();
        await Write(b,HttpMethod.Post,$"/posts/{p.Id}/comments",new CreateComment(Guid.NewGuid(),"Reply",parent.Id));var reply=(await client.GetFromJsonAsync<CommentPage>($"/api/v1/posts/{p.Id}/comments"))!.Items.Single(r=>r.ParentId==parent.Id);
        Assert.Single((await Alerts(a)).Items);
        await Write(b,HttpMethod.Put,"/me/profile",new{bio="",showRealName=true,firstName="PublicVisible",lastName="Person"});Assert.Contains("PublicVisible",await a.GetStringAsync("/api/v1/me/notifications"));
        await Write(b,HttpMethod.Put,"/me/profile",new{bio="",showRealName=false});Assert.DoesNotContain("PublicVisible",await a.GetStringAsync("/api/v1/me/notifications"));
        await Write(a,HttpMethod.Put,$"/relationships/{owner.Id}/follow",new{value=false});Assert.Empty((await Alerts(a)).Items);Assert.Equal(0,(await Alerts(a)).UnreadCount);
        await Write(a,HttpMethod.Put,$"/relationships/{owner.Id}/follow",new{value=true});Assert.Single((await Alerts(a)).Items);
        await Write(b,HttpMethod.Delete,$"/comments/{reply.Id}");Assert.Empty((await Alerts(a)).Items);
        await Write(a,HttpMethod.Put,$"/posts/{p.Id}/like",new{value=true});Assert.Contains((await Alerts(client)).Items,n=>n.Kind=="PostLike");
        await Write(a,HttpMethod.Put,$"/posts/{p.Id}/like",new{value=false});Assert.DoesNotContain((await Alerts(client)).Items,n=>n.Kind=="PostLike");
        await Write(client,HttpMethod.Delete,$"/posts/{p.Id}");Assert.DoesNotContain((await Alerts(client)).Items,n=>n.PostId==p.Id);
        await Write(a,HttpMethod.Put,$"/relationships/{owner.Id}/follow",new{value=false});Assert.DoesNotContain((await Alerts(client)).Items,n=>n.Kind=="Follow"&&n.ActorId==follower.Id);
    }
    [Fact]
    public async Task Notification_preferences_stop_new_alerts_and_toggle_retries_do_not_spam()
    {
        var (owner,_)=await Register(client);using var actor=NewClient();await Register(actor);
        await Write(client,HttpMethod.Put,"/me/notifications/preferences",new{value=false});Assert.False((await Alerts(client)).Enabled);
        var p=(await (await Write(client,HttpMethod.Post,"/posts",Post("Preference test"))).Content.ReadFromJsonAsync<PostView>())!;
        await Write(actor,HttpMethod.Put,$"/posts/{p.Id}/like",new{value=true});Assert.Empty((await Alerts(client)).Items);
        await Write(client,HttpMethod.Put,"/me/notifications/preferences",new{value=true});
        await Write(actor,HttpMethod.Put,$"/relationships/{owner.Id}/follow",new{value=true});var n=Assert.Single((await Alerts(client)).Items);
        await Write(client,HttpMethod.Put,$"/me/notifications/{n.Id}/read");
        await Write(actor,HttpMethod.Put,$"/relationships/{owner.Id}/follow",new{value=false});Assert.Empty((await Alerts(client)).Items);
        await Write(actor,HttpMethod.Put,$"/relationships/{owner.Id}/follow",new{value=true});var again=Assert.Single((await Alerts(client)).Items);Assert.Equal(n.Id,again.Id);Assert.True(again.IsRead);
        await Write(actor,HttpMethod.Put,$"/posts/{p.Id}/repost",new{value=true});Assert.Contains((await Alerts(client)).Items,x=>x.Kind=="Repost");
        await Write(actor,HttpMethod.Put,$"/posts/{p.Id}/repost",new{value=false});Assert.DoesNotContain((await Alerts(client)).Items,x=>x.Kind=="Repost");
    }
    [Fact]
    public async Task Notifications_paginate_with_scoped_cursors_and_new_alerts_stay_unread_after_read_all()
    {
        await Register(client);using var actor=NewClient();await Register(actor);
        var p=(await (await Write(client,HttpMethod.Post,"/posts",Post("Pagination test"))).Content.ReadFromJsonAsync<PostView>())!;
        for(var i=0;i<25;i++)Assert.Equal(HttpStatusCode.NoContent,(await Write(actor,HttpMethod.Post,$"/posts/{p.Id}/comments",new CreateComment(Guid.NewGuid(),"Comment "+i))).StatusCode);
        var first=await Alerts(client);Assert.Equal(20,first.Items.Count);Assert.Equal(25,first.UnreadCount);Assert.NotNull(first.NextCursor);
        var next=await Alerts(client,"?cursor="+Uri.EscapeDataString(first.NextCursor!));Assert.Equal(5,next.Items.Count);Assert.Null(next.NextCursor);Assert.Empty(first.Items.Select(n=>n.Id).Intersect(next.Items.Select(n=>n.Id)));
        Assert.Equal(HttpStatusCode.BadRequest,(await actor.GetAsync("/api/v1/me/notifications?cursor="+Uri.EscapeDataString(first.NextCursor!))).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest,(await client.GetAsync("/api/v1/me/notifications?unreadOnly=true&cursor="+Uri.EscapeDataString(first.NextCursor!))).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest,(await client.GetAsync("/api/v1/me/notifications?cursor="+new string('x',2049))).StatusCode);
        await Write(client,HttpMethod.Put,"/me/notifications/read-all");Assert.Empty((await Alerts(client,"?unreadOnly=true")).Items);
        await Write(actor,HttpMethod.Post,$"/posts/{p.Id}/comments",new CreateComment(Guid.NewGuid(),"New after read-all"));Assert.Equal(1,(await Alerts(client)).UnreadCount);
        Assert.Equal(HttpStatusCode.NotFound,(await Write(client,HttpMethod.Put,$"/me/notifications/{Guid.NewGuid()}/read")).StatusCode);
    }
}
