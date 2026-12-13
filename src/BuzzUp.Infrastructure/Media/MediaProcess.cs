using System.Diagnostics;
using System.ComponentModel;
using BuzzUp.Domain.Common;
namespace BuzzUp.Infrastructure.Media;
internal static class MediaProcess
{
 internal static async Task<string> RunAsync(string executable,IReadOnlyList<string> args,int seconds,CancellationToken ct)
 {
  var info=new ProcessStartInfo(executable){UseShellExecute=false,CreateNoWindow=true,RedirectStandardOutput=true,RedirectStandardError=true};foreach(var arg in args)info.ArgumentList.Add(arg);
  using var process=new Process{StartInfo=info};using var timeout=CancellationTokenSource.CreateLinkedTokenSource(ct);timeout.CancelAfter(TimeSpan.FromSeconds(seconds));
  var started=false;
  try{
   if(!process.Start())throw new InvalidOperationException("Media processor unavailable.");started=true;var output=process.StandardOutput.ReadToEndAsync(timeout.Token);var error=process.StandardError.ReadToEndAsync(timeout.Token);
   await process.WaitForExitAsync(timeout.Token);await error;if(process.ExitCode!=0)throw new RuleViolation("media_invalid");return await output;
  }catch(Win32Exception){throw new RuleViolation("media_processor_unavailable");}
  catch(OperationCanceledException)when(!ct.IsCancellationRequested){throw new RuleViolation("media_processing_timeout");}
  finally{if(started&&!process.HasExited){process.Kill(entireProcessTree:true);await process.WaitForExitAsync(CancellationToken.None);}}
 }
}
