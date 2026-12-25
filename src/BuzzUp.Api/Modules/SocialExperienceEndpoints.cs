using System.Security.Claims;
using BuzzUp.Api.Hosting;
using BuzzUp.Application;
using BuzzUp.Domain.Common;
using BuzzUp.Domain.Media;
using BuzzUp.Domain.Moderation;
namespace BuzzUp.Api;
internal static class SocialExperienceEndpoints
{
 private static Guid Actor(ClaimsPrincipal user)=>Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);
 private static Guid? Viewer(ClaimsPrincipal user)=>Guid.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier),out var id)?id:null;
 public static void MapSocialExperience(this WebApplication app)
 {
  var api=app.MapGroup("/api/v1").RequireRateLimiting(RateLimits.General);
  api.MapPut("/me/privacy",async(Privacy r,ClaimsPrincipal u,ProfileUseCases profiles,CancellationToken ct)=>{await profiles.PrivacyAsync(Actor(u),r.ShowRealName,ct);return Results.NoContent();}).RequireAuthorization();
  api.MapGet("/profiles/{username}/people",async(string username,string kind,int? offset,string? query,ClaimsPrincipal u,IProfileReader reader,CancellationToken ct)=>Results.Ok(await reader.PeopleAsync(username,kind,Viewer(u),offset??0,query,ct)));
  api.MapGet("/profiles/{username}/posts",async(string username,string? tab,string? cursor,ClaimsPrincipal u,IProfileReader reader,CancellationToken ct)=>Results.Ok(await reader.PostsAsync(username,tab??"all",Viewer(u),cursor,ct)));
  api.MapGet("/posts/{id:guid}/comments",async(Guid id,string? cursor,ClaimsPrincipal u,PostUseCases posts,IConversationStore comments,CancellationToken ct)=>{await posts.RequireAccessAsync(id,Viewer(u),ct);return Results.Ok(await comments.ReadAsync(id,Viewer(u),cursor,ct));});
  api.MapPost("/posts/{id:guid}/comments",async(Guid id,CreateComment request,ClaimsPrincipal u,ConversationUseCases comments,CancellationToken ct)=>{await comments.AddAsync(id,Actor(u),request,ct);return Results.NoContent();}).RequireAuthorization().AddEndpointFilter<LegalAgreementFilter>().RequireRateLimiting(RateLimits.Comment).PausedBy(SiteSwitch.Publishing);
  api.MapPut("/comments/{id:guid}",async(Guid id,EditComment request,ClaimsPrincipal u,ConversationUseCases comments,CancellationToken ct)=>{await comments.EditAsync(id,Actor(u),request.Body,request.Revision,ct);return Results.NoContent();}).RequireAuthorization().AddEndpointFilter<LegalAgreementFilter>().RequireRateLimiting(RateLimits.Comment).PausedBy(SiteSwitch.Publishing);
  api.MapDelete("/comments/{id:guid}",async(Guid id,ClaimsPrincipal u,ConversationUseCases comments,CancellationToken ct)=>{await comments.RemoveAsync(id,Actor(u),ct);return Results.NoContent();}).RequireAuthorization().AddEndpointFilter<LegalAgreementFilter>();
  api.MapPut("/comments/{id:guid}/like",async(Guid id,Toggle request,ClaimsPrincipal u,ConversationUseCases comments,CancellationToken ct)=>{await comments.LikeAsync(id,Actor(u),request.Value,ct);return Results.NoContent();}).RequireAuthorization().AddEndpointFilter<LegalAgreementFilter>().RequireRateLimiting(RateLimits.React);
  api.MapPut("/posts/{id:guid}/repost",async(Guid id,Toggle request,ClaimsPrincipal u,ConversationUseCases comments,CancellationToken ct)=>{await comments.RepostAsync(id,Actor(u),request.Value,ct);return Results.NoContent();}).RequireAuthorization().AddEndpointFilter<LegalAgreementFilter>().RequireRateLimiting(RateLimits.React);
  api.MapPut("/posts/{id:guid}/downloads",async(Guid id,Toggle r,ClaimsPrincipal u,ConversationUseCases service,CancellationToken ct)=>{await service.DownloadsAsync(id,Actor(u),r.Value,ct);return Results.NoContent();}).RequireAuthorization().AddEndpointFilter<LegalAgreementFilter>();
  api.MapPut("/media/{id:guid}/description",async(Guid id,Description r,ClaimsPrincipal u,IMediaAssetStore media,CancellationToken ct)=>{await media.DescribeAsync(id,Actor(u),r.Alt??"",ct);return Results.NoContent();}).RequireAuthorization().AddEndpointFilter<LegalAgreementFilter>();
  api.MapPost("/media/uploads",async(HttpRequest request,ClaimsPrincipal u,MediaService media,IUploadGate gate,CancellationToken ct)=>{
   using var place=gate.Enter(Actor(u));await media.RequireCapacityAsync(Actor(u),ct);
   if(!request.HasFormContentType)throw new RuleViolation("media_invalid");var form=await request.ReadFormAsync(ct);if(form.Files.Count!=1)throw new RuleViolation("media_invalid");
   if(!Enum.TryParse<MediaPurpose>(form["purpose"],true,out var purpose)||!Enum.IsDefined(purpose))throw new RuleViolation("media_invalid");
   MediaCrop? crop=null;if(form.ContainsKey("crop")){if(form["crop"].ToString().Length>512)throw new RuleViolation("crop_invalid");try{crop=System.Text.Json.JsonSerializer.Deserialize<MediaCrop>(form["crop"].ToString(),new System.Text.Json.JsonSerializerOptions{PropertyNameCaseInsensitive=true})??throw new RuleViolation("crop_invalid");}catch(System.Text.Json.JsonException){throw new RuleViolation("crop_invalid");}}
   await using var content=form.Files[0].OpenReadStream();return Results.Ok(await media.UploadAsync(Actor(u),purpose,form["alt"].ToString(),content,ct,crop));
  }).RequireAuthorization().RequireRateLimiting(RateLimits.Uploads).AddEndpointFilter<LegalAgreementFilter>().PausedBy(SiteSwitch.Uploads);
  api.MapGet("/media/{id:guid}",async(Guid id,bool? download,ClaimsPrincipal u,MediaService media,CancellationToken ct)=>{var file=await media.OpenAsync(id,Viewer(u),download??false,false,ct);return Results.File(file.Content,file.MimeType,download==true?file.FileName:null,enableRangeProcessing:true);}).RequireRateLimiting(RateLimits.Media);
  api.MapGet("/media/{id:guid}/poster",async(Guid id,ClaimsPrincipal u,MediaService media,CancellationToken ct)=>{var file=await media.OpenAsync(id,Viewer(u),false,true,ct);return Results.File(file.Content,file.MimeType,enableRangeProcessing:true);}).RequireRateLimiting(RateLimits.Media);
 }
 private sealed record Privacy(bool ShowRealName);
 private sealed record Description(string Alt);
 private sealed record EditComment(string Body,int Revision);
 private sealed record Toggle(bool Value);
}
