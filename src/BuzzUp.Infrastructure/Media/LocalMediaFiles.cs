using static BuzzUp.Infrastructure.Media.MediaProcess;
using System.Diagnostics;
using System.ComponentModel;
using System.Text.Json;
using System.Text.RegularExpressions;
using BuzzUp.Application;
using BuzzUp.Domain.Common;
using BuzzUp.Domain.Media;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
namespace BuzzUp.Infrastructure.Media;
// Local filesystem adapter. No uploaded filename or URL is passed to FFmpeg or used as a storage path.
public sealed class LocalMediaFiles(IConfiguration config,IHostEnvironment env,UploadGate gate):IMediaFiles
{
 private string Root=>Path.GetFullPath(config["Media:Root"]??Path.Combine(env.ContentRootPath,"../../.data/media"));
 private string PathFor(string key)
 {
  if(!Regex.IsMatch(key,@"^[a-f0-9]{32}(?:-poster)?\.(webp|mp4|jpg)$"))throw new RuleViolation("media_unavailable");
  return Path.Combine(Root,key);
 }
 public Task<Stream> OpenAsync(string key,CancellationToken ct)
 {
  ct.ThrowIfCancellationRequested();var path=PathFor(key);if(!File.Exists(path))throw new RuleViolation("media_unavailable");
  return Task.FromResult<Stream>(new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.Read,65536,FileOptions.Asynchronous));
 }
 public Task DeleteAsync(ProcessedMedia media,CancellationToken ct)
 {
  File.Delete(PathFor(media.StorageKey));if(media.PosterKey is not null)File.Delete(PathFor(media.PosterKey));return Task.CompletedTask;
 }
 public IEnumerable<string> ListOlderThan(DateTimeOffset limit)=>!Directory.Exists(Root)?[]:new DirectoryInfo(Root).EnumerateFiles()
  .Where(f=>f.LastWriteTimeUtc<limit.UtcDateTime&&Regex.IsMatch(f.Name,@"^[a-f0-9]{32}(?:-poster)?\.(webp|mp4|jpg|input)$")).Select(f=>f.Name);
 public void DeleteOrphan(string key){if(Regex.IsMatch(key,@"^[a-f0-9]{32}\.input$"))File.Delete(Path.Combine(Root,key));else File.Delete(PathFor(key));}
 public long? FreeBytes(){try{return new DriveInfo(Path.GetPathRoot(Root)!).AvailableFreeSpace;}catch(Exception e)when(e is IOException or UnauthorizedAccessException or ArgumentException){return null;}}
 private long SizeOf(string output,string? poster)=>new FileInfo(PathFor(output)).Length+(poster is null?0:new FileInfo(PathFor(poster)).Length);
 private async Task<double> MeasureAsync(string path,CancellationToken ct)=>double.TryParse((await RunAsync(config["Media:FFprobe"]??"ffprobe",["-v","error","-protocol_whitelist","file","-show_entries","format=duration","-of","csv=p=0",path],15,ct)).Trim(),System.Globalization.NumberStyles.Float,System.Globalization.CultureInfo.InvariantCulture,out var seconds)&&double.IsFinite(seconds)&&seconds>0?seconds:throw new RuleViolation("media_invalid");
 public async Task<ProcessedMedia> ProcessAsync(Stream content,MediaPurpose purpose,CancellationToken ct,MediaCrop? crop=null)
 {
  Directory.CreateDirectory(Root);var name=Guid.NewGuid().ToString("N");var input=Path.Combine(Root,name+".input");
  string? output=null,poster=null;var completed=false;
  try{
   await using(var file=new FileStream(input,FileMode.CreateNew,FileAccess.Write,FileShare.None,65536,FileOptions.Asynchronous)){
    var buffer=new byte[65536];long total=0;int n;while((n=await content.ReadAsync(buffer,ct))>0){total+=n;if(total>50*1024*1024)throw new RuleViolation("media_too_large");await file.WriteAsync(buffer.AsMemory(0,n),ct);}if(total==0)throw new RuleViolation("media_invalid");
   }
   var header=new byte[16];await using(var file=File.OpenRead(input)){await file.ReadExactlyAsync(header,ct);}
   var image=header[0]==0xff&&header[1]==0xd8||header[0]==137&&header[1]==80&&header[2]==78&&header[3]==71||System.Text.Encoding.ASCII.GetString(header,0,4)=="RIFF"&&System.Text.Encoding.ASCII.GetString(header,8,4)=="WEBP";
   var gif=System.Text.Encoding.ASCII.GetString(header,0,6) is "GIF87a" or "GIF89a";
   var video=System.Text.Encoding.ASCII.GetString(header,4,4)=="ftyp"||header[0]==0x1a&&header[1]==0x45&&header[2]==0xdf&&header[3]==0xa3;
   if(!image&&!video&&!gif||purpose is MediaPurpose.Avatar or MediaPurpose.Cover&&!(image||gif))throw new RuleViolation("media_invalid");
   if((image||gif)&&new FileInfo(input).Length>8*1024*1024)throw new RuleViolation("media_too_large");
   // The signature decides the reader: FFmpeg never guesses among its other formats.
   string[] reader=gif?["-f","gif"]:header[0]==0x1a?["-f","matroska"]:video?["-f","mov"]:header[0]==0xff?["-f","jpeg_pipe"]:header[0]==137?["-f","png_pipe"]:["-f","webp_pipe"];
   using var turn=await gate.ProcessAsync(ct);
   var metadata=await RunAsync(config["Media:FFprobe"]??"ffprobe",["-v","error","-protocol_whitelist","file,pipe",..reader,"-show_entries","stream=codec_type,codec_name,width,height:format=duration","-of","json",input],15,ct);
   using var json=JsonDocument.Parse(metadata);var stream=json.RootElement.GetProperty("streams").EnumerateArray().FirstOrDefault(s=>s.GetProperty("codec_type").GetString()=="video");
   if(stream.ValueKind==JsonValueKind.Undefined)throw new RuleViolation("media_invalid");
   var width=stream.GetProperty("width").GetInt32();var height=stream.GetProperty("height").GetInt32();
   if(width<=0||height<=0||width>8192||height>8192||(long)width*height>16_777_216)throw new RuleViolation("media_dimensions_invalid");
   double duration=0;if(video||gif){if(!json.RootElement.GetProperty("format").TryGetProperty("duration",out var d)||!double.TryParse(d.GetString(),System.Globalization.NumberStyles.Float,System.Globalization.CultureInfo.InvariantCulture,out duration)||!double.IsFinite(duration)||duration<=0||duration>(gif?15:180))throw new RuleViolation("video_duration_invalid");}
   if(purpose is MediaPurpose.Avatar or MediaPurpose.Cover){
    output=name+".webp";if(gif)poster=name+"-poster.jpg";
    var result=await ProfilePictureProcessor.ProcessAsync(config["Media:FFmpeg"]??"ffmpeg",input,PathFor(output),poster is null?null:PathFor(poster),purpose,gif,width,height,duration,crop,reader,ct);
    completed=true;return result with{StorageKey=output,PosterKey=poster,Bytes=SizeOf(output,poster)};
   }
   if(crop is not null)throw new RuleViolation("media_invalid");
   output=name+(image?".webp":".mp4");
   var ffmpeg=config["Media:FFmpeg"]??"ffmpeg";
   if(image)await RunAsync(ffmpeg,["-nostdin","-v","error","-protocol_whitelist","file,pipe","-threads","2",..reader,"-i",input,"-frames:v","1","-vf","scale=w='min(2048,iw)':h='min(2048,ih)':force_original_aspect_ratio=decrease","-map_metadata","-1","-c:v","libwebp","-quality","82",PathFor(output)],45,ct);
   else{
    var inputOptions=gif?new[]{"-ignore_loop","1"}:Array.Empty<string>();
    await RunAsync(ffmpeg,["-nostdin","-v","error","-protocol_whitelist","file,pipe","-threads","2",..inputOptions,..reader,"-i",input,"-t",gif?"16":"182","-map","0:v:0","-map","0:a:0?","-vf","scale=w='min(1280,iw)':h='min(1280,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2","-c:v","libx264","-preset","veryfast","-threads","2","-crf","25","-pix_fmt","yuv420p","-c:a","aac","-b:a","128k","-movflags","+faststart","-map_metadata","-1","-fs","78643200",PathFor(output)],120,ct);
    // The declared duration can lie; the converted file cannot.
    duration=await MeasureAsync(PathFor(output),ct);if(duration>(gif?15.5:181))throw new RuleViolation("video_duration_invalid");duration=Math.Min(duration,180);
    poster=name+"-poster.jpg";await RunAsync(ffmpeg,["-nostdin","-v","error","-i",PathFor(output),"-frames:v","1","-map_metadata","-1",PathFor(poster)],15,ct);
   }
   if(new FileInfo(PathFor(output)).Length>=75*1024*1024)throw new RuleViolation("media_too_large");
   completed=true;var ratio=Math.Min(1d,Math.Min((image?2048d:1280d)/width,(image?2048d:1280d)/height));
   return new(output,poster,image?"image/webp":"video/mp4",image?MediaKind.Image:gif?MediaKind.Gif:MediaKind.Video,Math.Max(1,(int)(width*ratio)),Math.Max(1,(int)(height*ratio)),duration,SizeOf(output,poster));
  }catch(EndOfStreamException){throw new RuleViolation("media_invalid");}
  finally{File.Delete(input);if(!completed){if(output is not null)File.Delete(PathFor(output));if(poster is not null)File.Delete(PathFor(poster));}}
 }
}
