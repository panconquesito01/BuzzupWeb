using System.Text;
using System.Text.Json;
using BuzzUp.Application;
using BuzzUp.Domain.Common;
using BuzzUp.Domain.Media;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
namespace BuzzUp.Infrastructure.Profiles;
public sealed class ProfileReader(BuzzUpDbContext db,SocialStore social):IProfileReader
{
 public async Task<PeoplePage> PeopleAsync(string username,string kind,Guid? viewer,int offset,string? query,CancellationToken ct)
 {
  if(query?.Length>100)throw new RuleViolation("query_invalid");
  var term=(query??"").Trim().TrimStart('@').ToLowerInvariant();
  if(offset<0||offset>100000||kind is not("followers" or "following"))throw new RuleViolation("query_invalid");
  var profile=await db.Profiles.AsNoTracking().SingleOrDefaultAsync(p=>p.Username==username.ToLower(),ct)??throw new RuleViolation("profile_unavailable");
  var people=db.Profiles.Where(p=>kind=="followers"?db.Follows.Any(f=>f.FolloweeId==profile.Id&&f.FollowerId==p.Id):db.Follows.Any(f=>f.FollowerId==profile.Id&&f.FolloweeId==p.Id));
  if(term.Length>0)people=people.Where(p=>p.Username.Contains(term)||p.ShowRealName&&(p.FirstName+" "+p.LastName).ToLower().Contains(term));
  var list=await social.PublicProfiles(people.OrderBy(p=>p.Username).Skip(offset).Take(21),viewer).ToListAsync(ct);int? next=null;if(list.Count>20){list.RemoveAt(20);next=offset+20;}return new(list,next);
 }
 private sealed record Cursor(string User,string Tab,DateTimeOffset At,Guid Id);
 public async Task<FeedPage> PostsAsync(string username,string tab,Guid? viewer,string? cursor,CancellationToken ct)
 {
  if(tab is not("all" or "photos" or "videos" or "reposts"))throw new RuleViolation("query_invalid");
  var p=await db.Profiles.AsNoTracking().SingleOrDefaultAsync(p=>p.Username==username.ToLower(),ct)??throw new RuleViolation("profile_unavailable");
  var q=social.Eligible(viewer).Where(x=>tab=="reposts"?db.Reposts.Any(r=>r.AccountId==p.Id&&r.PostId==x.Id):tab=="all"?x.AuthorId==p.Id||db.Reposts.Any(r=>r.AccountId==p.Id&&r.PostId==x.Id):x.AuthorId==p.Id);
  if(tab=="photos"||tab=="videos"){var kind=tab=="photos"?MediaKind.Image:MediaKind.Video;q=q.Where(x=>db.PostAttachments.Any(a=>a.PostId==x.Id&&db.MediaAssets.Any(m=>m.Id==a.MediaId&&(m.Kind==kind||tab=="photos"&&m.Kind==MediaKind.Gif))));}
  var timeline=q.Select(x=>new{x.Id,At=db.Reposts.Where(r=>r.AccountId==p.Id&&r.PostId==x.Id).Select(r=>(DateTimeOffset?)r.CreatedAt).Max()??x.CreatedAt});
  if(!string.IsNullOrWhiteSpace(cursor)){Cursor c;try{c=JsonSerializer.Deserialize<Cursor>(Encoding.UTF8.GetString(Convert.FromBase64String(cursor)))??throw new FormatException();}catch(Exception e)when(e is FormatException or JsonException){throw new RuleViolation("cursor_invalid");}if(c.User!=p.Username||c.Tab!=tab)throw new RuleViolation("cursor_invalid");timeline=timeline.Where(x=>x.At<c.At||x.At==c.At&&x.Id.CompareTo(c.Id)<0);}
  var rows=await timeline.OrderByDescending(x=>x.At).ThenByDescending(x=>x.Id).Take(21).ToListAsync(ct);string? next=null;if(rows.Count>20){rows.RemoveAt(20);var last=rows[^1];next=Convert.ToBase64String(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(new Cursor(p.Username,tab,last.At,last.Id))));}
  var ids=rows.Select(x=>x.Id).ToArray();var posts=await social.ProjectAsync(social.Eligible(viewer).Where(x=>ids.Contains(x.Id)),viewer,ct);var byId=posts.ToDictionary(x=>x.Id);return new(rows.Where(r=>byId.ContainsKey(r.Id)).Select(r=>byId[r.Id]).ToList(),next);
 }
}
