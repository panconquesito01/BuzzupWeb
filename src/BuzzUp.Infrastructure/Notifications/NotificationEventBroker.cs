using System.Runtime.CompilerServices;
using System.Threading.Channels;
using BuzzUp.Application;
namespace BuzzUp.Infrastructure.Notifications;
public sealed class NotificationEventBroker:INotificationEvents
{
    private readonly object gate=new();
    private readonly Dictionary<Guid,Dictionary<Guid,Channel<NotificationSignal>>> subscribers=new();
    private bool connected;
    public void Changed(Guid accountId)
    {
        Channel<NotificationSignal>[] targets;
        lock(gate)targets=subscribers.TryGetValue(accountId,out var channels)?channels.Values.ToArray():[];
        foreach(var channel in targets)channel.Writer.TryWrite(NotificationSignal.Changed);
    }
    public void Connection(bool value)
    {
        Channel<NotificationSignal>[] targets;
        lock(gate){connected=value;targets=subscribers.Values.SelectMany(c=>c.Values).ToArray();}
        foreach(var channel in targets)channel.Writer.TryWrite(value?NotificationSignal.Ready:NotificationSignal.Reconnecting);
    }
    public async IAsyncEnumerable<NotificationSignal> Subscribe(Guid accountId,[EnumeratorCancellation] CancellationToken ct)
    {
        var id=Guid.NewGuid();var channel=Channel.CreateBounded<NotificationSignal>(new BoundedChannelOptions(1){FullMode=BoundedChannelFullMode.DropOldest,SingleReader=true,SingleWriter=false});
        bool ready;
        lock(gate){if(!subscribers.TryGetValue(accountId,out var channels))subscribers[accountId]=channels=new();channels[id]=channel;ready=connected;}
        try {
            yield return ready?NotificationSignal.Ready:NotificationSignal.Reconnecting;
            await foreach(var signal in channel.Reader.ReadAllAsync(ct))yield return signal;
        }
        finally {lock(gate){if(subscribers.TryGetValue(accountId,out var channels)){channels.Remove(id);if(channels.Count==0)subscribers.Remove(accountId);}}channel.Writer.TryComplete();}
    }
}
