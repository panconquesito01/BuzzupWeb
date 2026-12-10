using System.Net;
using System.Net.Http.Json;
using BuzzUp.Application;

namespace BuzzUp.Tests;
public sealed partial class ApiTests
{
    private static byte[] SyntheticPng() => Convert.FromBase64String("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGMwCf0KRAwQCgAm0gX5dptQZwAAAABJRU5ErkJggg==");
    private static async Task<HttpResponseMessage> Upload(HttpClient c, byte[] bytes, string purpose = "Post", string fileName = "fixture.png", string mime = "image/png")
    {
        var csrf = await c.GetFromJsonAsync<System.Text.Json.JsonElement>("/api/v1/security/csrf");
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/v1/media/uploads");
        request.Headers.Add("X-CSRF-TOKEN", csrf.GetProperty("token").GetString());
        var form = new MultipartFormDataContent();
        var file = new ByteArrayContent(bytes);
        file.Headers.ContentType = new(mime);
        form.Add(file, "file", fileName); form.Add(new StringContent(purpose), "purpose");form.Add(new StringContent("Synthetic blue square"), "alt");
        request.Content = form;
        return await c.SendAsync(request);
    }

    [Fact]
    public async Task Images_upload_with_real_processing_and_private_previews_even_above_default_body_limit()
    {
        var (account, _) = await Register(client);
        using var guest = NewClient();
        var bytes = SyntheticPng().Concat(new byte[300 * 1024]).ToArray();
        using var uploaded = await Upload(client, bytes);
        Assert.True(uploaded.IsSuccessStatusCode, await uploaded.Content.ReadAsStringAsync());
        var media = (await uploaded.Content.ReadFromJsonAsync<MediaView>())!;
        Assert.Equal("image", media.Kind);
        using var preview = await client.GetAsync(media.Url);
        Assert.Equal(HttpStatusCode.OK, preview.StatusCode);
        Assert.Equal("image/webp", preview.Content.Headers.ContentType!.MediaType);
        Assert.Equal(HttpStatusCode.NotFound, (await guest.GetAsync(media.Url)).StatusCode);
        using var invalid = await Upload(client, System.Text.Encoding.UTF8.GetBytes("<svg onload='bad()'>not an accepted image</svg>"));
        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
    }
}
