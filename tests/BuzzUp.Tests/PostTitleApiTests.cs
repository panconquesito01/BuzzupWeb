using System.Net;
using System.Net.Http.Json;
using BuzzUp.Application;

namespace BuzzUp.Tests;
public sealed partial class ApiTests
{
 [Fact]
 public async Task Post_title_is_optional_supports_title_only_and_is_searchable()
 {
  await Register(client);
  var ordinary=await Write(client,HttpMethod.Post,"/posts",Post("Still valid without a title"));Assert.Equal(HttpStatusCode.Created,ordinary.StatusCode);Assert.Equal("",(await ordinary.Content.ReadFromJsonAsync<PostView>())!.Title);
  var request=Post("") with {Title="  Nebulosa: una nueva conversación  "};
  var created=await Write(client,HttpMethod.Post,"/posts",request);Assert.Equal(HttpStatusCode.Created,created.StatusCode);
  var post=(await created.Content.ReadFromJsonAsync<PostView>())!;Assert.Equal("Nebulosa: una nueva conversación",post.Title);Assert.Equal("",post.Body);
  using var guest=NewClient();var read=(await guest.GetFromJsonAsync<PostView>($"/api/v1/posts/{post.Id}"))!;Assert.Equal(post.Title,read.Title);
  Assert.Single((await guest.GetFromJsonAsync<FeedPage>("/api/v1/feed?query=nebulosa"))!.Items);
  Assert.Equal(HttpStatusCode.Created,(await Write(client,HttpMethod.Post,"/posts",request)).StatusCode);
  Assert.Equal(HttpStatusCode.Conflict,(await Write(client,HttpMethod.Post,"/posts",request with {Title="Another title"})).StatusCode);
  Assert.Equal(HttpStatusCode.BadRequest,(await Write(client,HttpMethod.Post,"/posts",Post("") with {Title="   "})).StatusCode);
  Assert.Equal(HttpStatusCode.Created,(await Write(client,HttpMethod.Post,"/posts",Post("Description") with {Title="  "})).StatusCode);
 }
 [Fact]
 public async Task Post_title_edit_validates_length_ownership_and_keeps_description_and_interactions()
 {
  await Register(client);using var other=NewClient();await Register(other);
  var created=await Write(client,HttpMethod.Post,"/posts",Post("Description stays independent") with {Title="Original title"});
  var post=(await created.Content.ReadFromJsonAsync<PostView>())!;await Write(client,HttpMethod.Put,$"/posts/{post.Id}/like",new{value=true});
  var request=Edit(post,post.Body) with{Title="A changed title"};
  Assert.Equal(HttpStatusCode.Forbidden,(await Write(other,HttpMethod.Put,$"/posts/{post.Id}",request)).StatusCode);
  var response=await Write(client,HttpMethod.Put,$"/posts/{post.Id}",request);Assert.Equal(HttpStatusCode.OK,response.StatusCode);post=(await response.Content.ReadFromJsonAsync<PostView>())!;
  Assert.Equal("A changed title",post.Title);Assert.Equal("Description stays independent",post.Body);Assert.Equal(1,post.Likes);
  Assert.Equal(HttpStatusCode.OK,(await Write(client,HttpMethod.Put,$"/posts/{post.Id}",request)).StatusCode);
  var invalid=await Write(client,HttpMethod.Put,$"/posts/{post.Id}",Edit(post,post.Body) with{Title=new string('x',201)});Assert.Equal(HttpStatusCode.BadRequest,invalid.StatusCode);Assert.Contains("post_title_invalid",await invalid.Content.ReadAsStringAsync());
  Assert.Equal(HttpStatusCode.BadRequest,(await Write(client,HttpMethod.Post,"/posts",Post("Description") with{Title=new string('x',201)})).StatusCode);
  Assert.Equal(HttpStatusCode.OK,(await Write(client,HttpMethod.Put,$"/posts/{post.Id}",Edit(post,post.Body) with{Title=""})).StatusCode);
  Assert.Equal("",(await client.GetFromJsonAsync<PostView>($"/api/v1/posts/{post.Id}"))!.Title);
 }
}
