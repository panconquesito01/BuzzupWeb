using System.Net;
using System.Net.Http.Json;
using BuzzUp.Application;
using BuzzUp.Domain.Publishing;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace BuzzUp.Tests;
public sealed partial class ApiTests
{
    [Fact]
    public async Task Comment_attachments_preserve_ownership_idempotency_audience_and_removal()
    {
        var (author, _) = await Register(client);
        using var commenter = NewClient(); var (writer, _) = await Register(commenter);
        using var reader = NewClient(); await Register(reader);
        var created = await Write(client, HttpMethod.Post, "/posts", Post("Synthetic private media thread", PostAudience.Followers));
        var post = (await created.Content.ReadFromJsonAsync<PostView>())!;
        await Write(commenter, HttpMethod.Put, $"/relationships/{author.Id}/follow", new {value=true});
        await Write(reader, HttpMethod.Put, $"/relationships/{author.Id}/follow", new {value=true});
        using var upload = await Upload(commenter, SyntheticPng(), "Comment");
        Assert.True(upload.IsSuccessStatusCode, await upload.Content.ReadAsStringAsync());
        var media = (await upload.Content.ReadFromJsonAsync<MediaView>())!;
        Assert.Equal(HttpStatusCode.NotFound, (await reader.GetAsync(media.Url)).StatusCode);
        var request = new CreateComment(Guid.NewGuid(), "", MediaIds:[media.Id]);
        Assert.Equal(HttpStatusCode.NotFound, (await Write(client,HttpMethod.Post,$"/posts/{post.Id}/comments",request)).StatusCode);
        var attempts=await Task.WhenAll(Write(commenter,HttpMethod.Post,$"/posts/{post.Id}/comments",request),Write(commenter,HttpMethod.Post,$"/posts/{post.Id}/comments",request));
        foreach(var response in attempts)Assert.Equal(HttpStatusCode.NoContent,response.StatusCode);
        var page=(await commenter.GetFromJsonAsync<CommentPage>($"/api/v1/posts/{post.Id}/comments"))!;
        var comment=Assert.Single(page.Items);Assert.Equal("",comment.Body);Assert.Equal(media.Id,Assert.Single(comment.Media!).Id);
        Assert.DoesNotContain("PrivateFirst",await reader.GetStringAsync($"/api/v1/posts/{post.Id}/comments"));
        Assert.Equal(HttpStatusCode.OK,(await reader.GetAsync(media.Url)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound,(await reader.GetAsync(media.Url+"?download=true")).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict,(await Write(commenter,HttpMethod.Post,$"/posts/{post.Id}/comments",request with{Body="Changed retry"})).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict,(await Write(commenter,HttpMethod.Post,$"/posts/{post.Id}/comments",request with{RequestId=Guid.NewGuid()})).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent,(await Write(commenter,HttpMethod.Put,$"/comments/{comment.Id}",new{body="",revision=comment.Revision})).StatusCode);
        await Write(reader,HttpMethod.Put,$"/relationships/{author.Id}/follow",new{value=false});
        Assert.Equal(HttpStatusCode.NotFound,(await reader.GetAsync(media.Url)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent,(await Write(client,HttpMethod.Delete,$"/comments/{comment.Id}")).StatusCode);
        var removed=Assert.Single((await client.GetFromJsonAsync<CommentPage>($"/api/v1/posts/{post.Id}/comments"))!.Items);
        Assert.True(removed.Removed);Assert.Empty(removed.Media!);Assert.Equal(Guid.Empty,removed.AuthorId);
        Assert.Equal(HttpStatusCode.NotFound,(await client.GetAsync(media.Url)).StatusCode);
        Assert.Equal(HttpStatusCode.OK,(await commenter.GetAsync(media.Url)).StatusCode);
        await using var scope=factory.Services.CreateAsyncScope();
        Assert.Equal(1,await scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>().Replies.CountAsync());
    }

    [Fact]
    public async Task Gif_comments_are_processed_with_download_choice_and_withdrawal_enforced()
    {
        await Register(client);using var guest=NewClient();
        var created=await Write(client,HttpMethod.Post,"/posts",Post("Synthetic animated media thread"));
        var post=(await created.Content.ReadFromJsonAsync<PostView>())!;
        using var upload=await Upload(client,Convert.FromBase64String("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"),"Comment","fixture.gif","image/gif");
        Assert.True(upload.IsSuccessStatusCode,await upload.Content.ReadAsStringAsync());
        var media=(await upload.Content.ReadFromJsonAsync<MediaView>())!;
        Assert.Equal("gif",media.Kind);Assert.InRange(media.Duration,0.1,15);Assert.NotNull(media.PosterUrl);
        var request=new CreateComment(Guid.NewGuid(),"",MediaIds:[media.Id],AllowDownloads:true);
        Assert.Equal(HttpStatusCode.NoContent,(await Write(client,HttpMethod.Post,$"/posts/{post.Id}/comments",request)).StatusCode);
        using var download=await guest.GetAsync(media.Url+"?download=true");Assert.Equal(HttpStatusCode.OK,download.StatusCode);Assert.Equal("video/mp4",download.Content.Headers.ContentType!.MediaType);
        Assert.Equal(HttpStatusCode.OK,(await guest.GetAsync(media.PosterUrl)).StatusCode);
        await Write(client,HttpMethod.Delete,$"/posts/{post.Id}");
        Assert.Equal(HttpStatusCode.NotFound,(await guest.GetAsync(media.Url)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound,(await guest.GetAsync(media.PosterUrl)).StatusCode);
    }

    [Fact]
    public async Task Uploads_distinguish_pending_agreements_size_limits_and_unavailable_processor()
    {
        var (account, _)=await Register(client);
        var oversized=SyntheticPng().Concat(new byte[8*1024*1024]).ToArray();
        using var large=await Upload(client,oversized);Assert.Equal(HttpStatusCode.RequestEntityTooLarge,large.StatusCode);Assert.Contains("media_too_large",await large.Content.ReadAsStringAsync());
        await using(var scope=factory.Services.CreateAsyncScope())await scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>().AgreementReceipts.Where(r=>r.AccountId==account.Id).ExecuteDeleteAsync();
        using var gated=await Upload(client,SyntheticPng());Assert.Equal(HttpStatusCode.Conflict,gated.StatusCode);Assert.Contains("agreements_required",await gated.Content.ReadAsStringAsync());
        Assert.Equal(HttpStatusCode.NoContent,(await Write(client,HttpMethod.Post,"/me/agreements",new{agreements=AcceptedAgreements(),locale="es"})).StatusCode);
        await using var unavailable=factory.WithWebHostBuilder(b=>b.UseSetting("Media:FFprobe",Path.Combine(mail,"missing-tool","ffprobe.exe")));
        using var other=unavailable.CreateClient(new(){BaseAddress=new Uri("http://localhost"),HandleCookies=true});
        await Register(other);
        using var failed=await Upload(other,SyntheticPng());Assert.Equal(HttpStatusCode.ServiceUnavailable,failed.StatusCode);Assert.Contains("media_processor_unavailable",await failed.Content.ReadAsStringAsync());
    }
    [Fact]
    public async Task Video_comments_support_range_playback_and_cannot_be_attached_as_post_media()
    {
        await Register(client);using var guest=NewClient();
        var path=Path.Combine(Path.GetTempPath(),"buzzup-video-"+Guid.NewGuid().ToString("N")+".mp4");
        byte[] bytes;
        try
        {
            var info=new System.Diagnostics.ProcessStartInfo("ffmpeg"){UseShellExecute=false,CreateNoWindow=true,RedirectStandardError=true};
            foreach(var arg in new[]{"-nostdin","-v","error","-f","lavfi","-i","color=c=0x3455F5:size=270x480:rate=12:duration=1","-c:v","libx264","-pix_fmt","yuv420p","-movflags","+faststart",path})info.ArgumentList.Add(arg);
            using var process=System.Diagnostics.Process.Start(info)!;var errors=process.StandardError.ReadToEndAsync();await process.WaitForExitAsync();Assert.True(process.ExitCode==0,await errors);bytes=await File.ReadAllBytesAsync(path);
        }finally{if(File.Exists(path))File.Delete(path);}
        using var upload=await Upload(client,bytes,"Comment","fixture.mp4","video/mp4");
        Assert.True(upload.IsSuccessStatusCode,await upload.Content.ReadAsStringAsync());var media=(await upload.Content.ReadFromJsonAsync<MediaView>())!;Assert.Equal("video",media.Kind);
        var bad=await Write(client,HttpMethod.Post,"/posts",Post("Wrong asset purpose") with{MediaIds=[media.Id]});Assert.Equal(HttpStatusCode.NotFound,bad.StatusCode);
        var created=await Write(client,HttpMethod.Post,"/posts",Post("Synthetic video discussion"));var post=(await created.Content.ReadFromJsonAsync<PostView>())!;
        Assert.Equal(HttpStatusCode.NoContent,(await Write(client,HttpMethod.Post,$"/posts/{post.Id}/comments",new CreateComment(Guid.NewGuid(),"",MediaIds:[media.Id]))).StatusCode);
        using var request=new HttpRequestMessage(HttpMethod.Get,media.Url);request.Headers.Range=new(0,127);using var range=await guest.SendAsync(request);Assert.Equal(HttpStatusCode.PartialContent,range.StatusCode);Assert.Equal(128,(await range.Content.ReadAsByteArrayAsync()).Length);
    }

}
