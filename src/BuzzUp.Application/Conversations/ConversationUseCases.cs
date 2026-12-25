using BuzzUp.Domain.Common;
using BuzzUp.Domain.Publishing;
using BuzzUp.Domain.Media;
namespace BuzzUp.Application;
public sealed class ConversationUseCases(ISocialStore social,IConversationStore store,PostUseCases posts,IClock clock,IMediaAssetStore media,IGifCatalog gifs)
{
 public async Task AddAsync(Guid postId,Guid actor,CreateComment request,CancellationToken ct)
 {
  await posts.RequireAccessAsync(postId,actor,ct);
  var ids=request.MediaIds?.ToArray()??[];
  if(request.GifId is not null&&ids.Length>0)throw new RuleViolation("gif_selection_conflict");
  if(ids.Length>4||ids.Distinct().Count()!=ids.Length)throw new RuleViolation("media_invalid");
  var assets=new List<MediaAsset>();
  foreach(var id in ids){var asset=await media.FindAsync(id,ct);if(asset is null||asset.OwnerId!=actor||asset.Purpose!=MediaPurpose.Comment)throw new RuleViolation("media_unavailable");assets.Add(asset);}
  if(assets.Any(a=>a.Kind is MediaKind.Video or MediaKind.Gif)&&assets.Count!=1)throw new RuleViolation("media_invalid");
  var body=(assets.Count>0||request.GifId is not null)&&string.IsNullOrWhiteSpace(request.Body)?"":TextRules.Required(request.Body,3000,"reply_body_invalid");
  var prior=await store.FindRequestAsync(actor,request.RequestId,ct);
  if(prior is not null){if(prior.PostId!=postId||prior.Body!=body||prior.ParentId!=request.ParentId||prior.GifId!=request.GifId||prior.AllowDownloads!=(ids.Length>0&&request.AllowDownloads)||!(await store.MediaIdsAsync(prior.Id,ct)).SequenceEqual(ids))throw new RuleViolation("idempotency_conflict");return;}
  var depth=0;if(request.ParentId is Guid parentId){var parent=await store.FindAsync(parentId,ct);if(parent is null||parent.PostId!=postId||parent.Removed||parent.ModerationHidden||!await social.CanSeeAccountAsync(parent.AuthorId,actor,ct))throw new RuleViolation("comment_unavailable");depth=parent.Depth+1;}
  if(depth>3)throw new RuleViolation("comment_depth_limit");
  if(request.GifId is not null)await gifs.ValidateAsync(request.GifId,ct);
  await store.AddAsync(Reply.Create(postId,actor,request.RequestId,request.ParentId,depth,body,clock.UtcNow,ids.Length>0,request.AllowDownloads,request.GifId),ids,ct);
 }
 public async Task EditAsync(Guid id,Guid actor,string body,int revision,CancellationToken ct){var c=await RequireAsync(id,actor,ct);c.Edit(actor,body,revision,clock.UtcNow);await store.SaveAsync(ct);}
 public async Task RemoveAsync(Guid id,Guid actor,CancellationToken ct){var c=await RequireAsync(id,actor,ct);if(c.Removed)return;var p=await social.FindPostAsync(c.PostId,ct)??throw new RuleViolation("post_unavailable");c.Remove(actor,p.AuthorId,clock.UtcNow);await store.SaveAsync(ct);}
 public async Task LikeAsync(Guid id,Guid actor,bool value,CancellationToken ct){var c=await RequireAsync(id,actor,ct);if(c.Removed||c.ModerationHidden||!await social.CanSeeAccountAsync(c.AuthorId,actor,ct))throw new RuleViolation("comment_unavailable");await store.SetLikeAsync(id,actor,value,ct);}
 public async Task DownloadsAsync(Guid id,Guid actor,bool value,CancellationToken ct){var p=await social.FindPostAsync(id,ct)??throw new RuleViolation("post_unavailable");p.ChangeDownloads(actor,value);await social.SaveAsync(ct);}
 public async Task RepostAsync(Guid id,Guid actor,bool value,CancellationToken ct){await posts.RequireAccessAsync(id,actor,ct);var p=await social.FindPostAsync(id,ct);if(p!.Audience!=PostAudience.Public)throw new RuleViolation("repost_private");await store.SetRepostAsync(id,actor,value,clock.UtcNow,ct);}
 private async Task<Reply> RequireAsync(Guid id,Guid actor,CancellationToken ct){var c=await store.FindAsync(id,ct)??throw new RuleViolation("comment_unavailable");await posts.RequireAccessAsync(c.PostId,actor,ct);return c;}
}
