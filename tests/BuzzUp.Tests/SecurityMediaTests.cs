using System.Diagnostics;
using System.Net;
using System.Net.Http.Json;
using System.Text;
using BuzzUp.Application;
using BuzzUp.Infrastructure.Maintenance;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
namespace BuzzUp.Tests;

public sealed partial class ApiTests
{
    private string MediaRoot => Path.Combine(mail, "media");
    private string[] Stored() => Directory.Exists(MediaRoot) ? Directory.GetFiles(MediaRoot) : [];
    private async Task Database(Func<BuzzUpDbContext, Task> action) { await using var s = factory.Services.CreateAsyncScope(); await action(s.ServiceProvider.GetRequiredService<BuzzUpDbContext>()); }
    private async Task Maintain() { await using var s = factory.Services.CreateAsyncScope(); await s.ServiceProvider.GetRequiredService<MaintenanceService>().RunAsync(default); }
    private async Task<byte[]> Synthetic(string extension, params string[] options)
    {
        Directory.CreateDirectory(mail); var path = Path.Combine(mail, Guid.NewGuid().ToString("N") + extension);
        using var p = Process.Start(new ProcessStartInfo("ffmpeg", ["-nostdin", "-v", "error", "-f", "lavfi", .. options, path]) { UseShellExecute = false })!;
        await p.WaitForExitAsync(); Assert.Equal(0, p.ExitCode); var bytes = await File.ReadAllBytesAsync(path); File.Delete(path); return bytes;
    }

    [Theory] [InlineData("video/mp4", "ftyp")] [InlineData("video/mp4", "#EXTM3U\nfile:///etc/passwd\n")] [InlineData("image/png", "<html><script>1</script></html>")]
    public async Task Disguised_files_are_rejected_without_leftovers(string mime, string content)
    {
        await Register(client); var bytes = Encoding.ASCII.GetBytes((content == "ftyp" ? "\0\0\0\u0018ftypisom" : content) + new string('x', 400));
        using var r = await Upload(client, bytes, "Post", "a", mime); Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode); Assert.Empty(Stored());
    }
    [Fact] public async Task Video_metadata_is_removed()
    {
        await Register(client); var bytes = await Synthetic(".mp4", "-i", "testsrc=s=64x64:r=5:d=1", "-metadata", "title=SYNTHETIC-MARKER", "-pix_fmt", "yuv420p");
        Assert.Contains("SYNTHETIC-MARKER", Encoding.Latin1.GetString(bytes)); using var r = await Upload(client, bytes, "Post", "a.mp4", "video/mp4"); Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        Assert.All(Stored(), f => Assert.DoesNotContain("SYNTHETIC-MARKER", Encoding.Latin1.GetString(File.ReadAllBytes(f))));
    }
    [Fact] public async Task S22_A_false_declared_duration_does_not_bypass_the_video_limit()
    {
        await Register(client); var bytes = await Synthetic(".webm", "-i", "testsrc=s=64x64:r=1:d=240", "-c:v", "libvpx", "-b:v", "20k", "-cpu-used", "8");
        var at = bytes.AsSpan().IndexOf(new byte[] { 0x44, 0x89, 0x88 }); Assert.True(at > 0); System.Buffers.Binary.BinaryPrimitives.WriteDoubleBigEndian(bytes.AsSpan(at + 3), 5000);
        using var r = await Upload(client, bytes, "Post", "a.webm", "video/webm"); Assert.Equal("400:video_duration_invalid", await Code(r)); Assert.Empty(Stored());
    }
    [Fact] public async Task S06_Uploads_respect_concurrency_and_daily_quota()
    {
        await Register(client); var responses = await Task.WhenAll(Enumerable.Range(0, 6).Select(_ => Upload(client, SyntheticPng())));
        Assert.Contains(responses, x => x.IsSuccessStatusCode); foreach (var x in responses.Where(x => !x.IsSuccessStatusCode)) Assert.Equal("503:media_queue_full", await Code(x));
        await using var small = factory.WithWebHostBuilder(b => b.UseSetting("Usage:FilesPerDay", "1")); using var c = small.CreateClient(new() { BaseAddress = new Uri("http://localhost") });
        await Register(c); Assert.Equal(HttpStatusCode.OK, (await Upload(c, SyntheticPng())).StatusCode); using var over = await Upload(c, SyntheticPng()); Assert.Equal("429:media_daily_quota", await Code(over));
    }
    [Fact] public async Task S12_Retention_deletes_unused_files_and_keeps_shared_ones()
    {
        await Register(client); async Task<MediaView> Add(string purpose) => (await (await Upload(client, SyntheticPng(), purpose)).Content.ReadFromJsonAsync<MediaView>())!;
        var avatar = await Add("Avatar"); await Write(client, HttpMethod.Put, "/me/profile", new { bio = "", showRealName = false, avatarId = avatar.Id, replacePictures = true });
        var published = await Add("Post"); var post = (await (await Write(client, HttpMethod.Post, "/posts", Post("Keep") with { MediaIds = [published.Id] })).Content.ReadFromJsonAsync<PostView>())!;
        var gone = await Add("Post"); var withdrawn = (await (await Write(client, HttpMethod.Post, "/posts", Post("Private once withdrawn") with { MediaIds = [gone.Id] })).Content.ReadFromJsonAsync<PostView>())!;
        await Write(client, HttpMethod.Delete, $"/posts/{withdrawn.Id}"); var unused = await Add("Post"); var recent = await Add("Post"); var old = DateTimeOffset.UtcNow.AddDays(-31);
        await Database(async db => { await db.MediaAssets.Where(a => a.Id != recent.Id).ExecuteUpdateAsync(s => s.SetProperty(a => a.CreatedAt, old)); await db.Posts.Where(p => p.Id == withdrawn.Id).ExecuteUpdateAsync(s => s.SetProperty(p => p.WithdrawnAt, old)); });
        Assert.Equal(5, Stored().Length); await Maintain(); Assert.Equal(3, Stored().Length);
        foreach (var id in new[] { avatar.Id, published.Id, recent.Id }) Assert.Equal(HttpStatusCode.OK, (await client.GetAsync($"/api/v1/media/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync($"/api/v1/media/{unused.Id}")).StatusCode);
        await Database(async db => Assert.Equal("", (await db.Posts.SingleAsync(p => p.Id == withdrawn.Id)).Body)); Assert.Equal("Keep", (await client.GetFromJsonAsync<PostView>($"/api/v1/posts/{post.Id}"))!.Body);
    }
}
