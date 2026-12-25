using System.Globalization;
using BuzzUp.Application;
using BuzzUp.Domain.Common;
using BuzzUp.Domain.Media;
namespace BuzzUp.Infrastructure.Media;
internal static class ProfilePictureProcessor
{
 internal static async Task<ProcessedMedia> ProcessAsync(string ffmpeg,string input,string output,string? poster,MediaPurpose purpose,bool animated,int width,int height,double duration,MediaCrop? crop,string[] reader,CancellationToken ct){
  var targetW=purpose==MediaPurpose.Avatar?512:1500;var targetH=purpose==MediaPurpose.Avatar?512:500;
  int x,y,w,h;
  if(crop is not null){
   if(!new[]{crop.X,crop.Y,crop.Width,crop.Height}.All(double.IsFinite)||crop.X<0||crop.Y<0||crop.Width<=0||crop.Height<=0||crop.X+crop.Width>1.00001||crop.Y+crop.Height>1.00001)throw new RuleViolation("crop_invalid");
   x=(int)Math.Round(crop.X*width);y=(int)Math.Round(crop.Y*height);w=(int)Math.Round(crop.Width*width);h=(int)Math.Round(crop.Height*height);
   if(w<2||h<2||x+w>width||y+h>height||Math.Abs((double)w/h-(double)targetW/targetH)>.15)throw new RuleViolation("crop_invalid");
  }else{var ratio=(double)targetW/targetH;w=Math.Min(width,(int)(height*ratio));h=Math.Max(1,Math.Min(height,(int)Math.Round(width/ratio)));x=(width-w)/2;y=(height-h)/2;}
  var filter=FormattableString.Invariant($"crop={w}:{h}:{x}:{y},scale={targetW}:{targetH}:flags=lanczos")+(animated?",fps=12":"");
  var inputOptions=animated?new[]{"-ignore_loop","1"}:Array.Empty<string>();var frames=animated?Array.Empty<string>():new[]{"-frames:v","1"};
  await MediaProcess.RunAsync(ffmpeg,["-nostdin","-v","error","-protocol_whitelist","file,pipe","-threads","2",..inputOptions,..reader,"-i",input,"-t","16","-an","-vf",filter,..frames,"-map_metadata","-1","-c:v",animated?"libwebp_anim":"libwebp","-quality",animated?"72":"85","-loop","0",output],90,ct);
  if(new FileInfo(output).Length>8*1024*1024)throw new RuleViolation("media_too_large");
  if(poster is not null)await MediaProcess.RunAsync(ffmpeg,["-nostdin","-v","error","-protocol_whitelist","file,pipe",..reader,"-i",input,"-vf",filter,"-frames:v","1","-map_metadata","-1",poster],20,ct);
  return new("",null,"image/webp",animated?MediaKind.Gif:MediaKind.Image,targetW,targetH,animated?duration:0);
 }
}
