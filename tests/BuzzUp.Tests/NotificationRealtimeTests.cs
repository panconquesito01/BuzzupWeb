using System.Net;
using System.Net.Http.Json;
using System.Threading.Channels;
using BuzzUp.Application;
using BuzzUp.Domain.Notifications;
using BuzzUp.Infrastructure.Notifications;
using BuzzUp.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
namespace BuzzUp.Tests;
public sealed partial class ApiTests
{
    private static async Task<string> NextActivityEvent(StreamReader reader, CancellationToken ct)
    {
        string? kind=null;
        while(await reader.ReadLineAsync(ct) is { } line) {
            if(line.StartsWith("event: ",StringComparison.Ordinal))kind=line[7..];
            if(line.StartsWith("data: ",StringComparison.Ordinal))Assert.Equal("data: {}",line);
            if(line.Length==0&&kind is not null)return kind;
        }
        throw new IOException("The activity stream ended before the expected event.");
    }
    [Fact]
    public async Task Activity_stream_is_authenticated_updates_after_commits_and_revokes_the_session()
    {
        var (owner,_)=await Register(client);using var other=NewClient();await Register(other);
        using var guest=NewClient();Assert.Equal(HttpStatusCode.Unauthorized,(await guest.GetAsync("/api/v1/me/notifications/events")).StatusCode);
        using var foreign=new HttpRequestMessage(HttpMethod.Get,"/api/v1/me/notifications/events");foreign.Headers.Add("Origin","https://untrusted.example.invalid");
        Assert.Equal(HttpStatusCode.Forbidden,(await client.SendAsync(foreign)).StatusCode);
        using var lifetime=new CancellationTokenSource(TimeSpan.FromSeconds(25));
        using var response=await client.GetAsync("/api/v1/me/notifications/events",HttpCompletionOption.ResponseHeadersRead,lifetime.Token);
        Assert.Equal(HttpStatusCode.OK,response.StatusCode);Assert.Equal("text/event-stream",response.Content.Headers.ContentType!.MediaType);Assert.True(response.Headers.CacheControl!.NoStore);Assert.Contains("no-transform",response.Headers.CacheControl.ToString());
        using var reader=new StreamReader(await response.Content.ReadAsStreamAsync(lifetime.Token));
        while(await NextActivityEvent(reader,lifetime.Token)!="ready"){}
        Assert.Equal(HttpStatusCode.NoContent,(await Write(other,HttpMethod.Put,$"/relationships/{owner.Id}/follow",new{value=true})).StatusCode);
        Assert.Equal("changed",await NextActivityEvent(reader,lifetime.Token));Assert.Single((await Alerts(client)).Items);
        await Write(client,HttpMethod.Put,"/me/notifications/read-all");
        Assert.Equal("changed",await NextActivityEvent(reader,lifetime.Token));Assert.Equal(0,(await Alerts(client)).UnreadCount);
        await Write(other,HttpMethod.Put,$"/relationships/{owner.Id}/follow",new{value=false});
        Assert.Equal("changed",await NextActivityEvent(reader,lifetime.Token));Assert.Empty((await Alerts(client)).Items);
        await using var scope=factory.Services.CreateAsyncScope();var db=scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>();
        await db.Users.Where(u=>u.Id==owner.Id).ExecuteUpdateAsync(s=>s.SetProperty(u=>u.SecurityStamp,Guid.NewGuid().ToString()));
        Assert.Equal("session-ended",await NextActivityEvent(reader,lifetime.Token));
        lifetime.Cancel();
    }
    [Fact]
    public async Task Postgres_activity_signals_are_commit_only_and_rollback_does_not_publish()
    {
        var (owner,_)=await Register(client);using var other=NewClient();var (actor,_)=await Register(other);
        var connection=new NpgsqlConnectionStringBuilder(Admin){Database=database,Pooling=false};
        await using var listener=new NpgsqlConnection(connection.ConnectionString);await listener.OpenAsync();
        await using(var command=new NpgsqlCommand("LISTEN buzzup_activity",listener))await command.ExecuteNonQueryAsync();
        var received=Channel.CreateUnbounded<string>();listener.Notification+=(_,e)=>received.Writer.TryWrite(e.Payload);
        using var lifetime=new CancellationTokenSource(TimeSpan.FromSeconds(15));
        var pump=Task.Run(async()=>{try{while(!lifetime.IsCancellationRequested)await listener.WaitAsync(lifetime.Token);}catch(OperationCanceledException)when(lifetime.IsCancellationRequested){} });
        try {
            await using var scope=factory.Services.CreateAsyncScope();var db=scope.ServiceProvider.GetRequiredService<BuzzUpDbContext>();
            await using(var tx=await db.Database.BeginTransactionAsync()) {
                db.Notifications.Add(SocialNotification.Create(owner.Id,actor.Id,NotificationKind.Follow,actor.Id,null,null,DateTimeOffset.UtcNow)!);
                await db.SaveChangesAsync();await Task.Delay(150);Assert.False(received.Reader.TryRead(out _));await tx.CommitAsync();
            }
            Assert.Equal(owner.Id.ToString(),await received.Reader.ReadAsync(lifetime.Token));
            await using(var tx=await db.Database.BeginTransactionAsync()) {
                await db.Notifications.Where(n=>n.RecipientId==owner.Id).ExecuteUpdateAsync(s=>s.SetProperty(n=>n.ReadAt,DateTimeOffset.UtcNow));
                await tx.RollbackAsync();
            }
            await Task.Delay(150);Assert.False(received.Reader.TryRead(out _));
        }finally {lifetime.Cancel();await pump;}
    }
    [Fact]
    public async Task Listener_reconnects_and_requests_a_fresh_snapshot_after_database_connection_loss()
    {
        var (owner,_)=await Register(client);
        using var lifetime=new CancellationTokenSource(TimeSpan.FromSeconds(20));
        await using var events=factory.Services.GetRequiredService<INotificationEvents>().Subscribe(owner.Id,lifetime.Token).GetAsyncEnumerator(lifetime.Token);
        while(await events.MoveNextAsync()&&events.Current!=NotificationSignal.Ready){}
        var pending=events.MoveNextAsync().AsTask();
        await using var connection=new NpgsqlConnection(new NpgsqlConnectionStringBuilder(Admin){Database=database}.ConnectionString);await connection.OpenAsync();
        await using(var command=new NpgsqlCommand("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname=current_database() AND application_name='BuzzUp activity listener' AND pid<>pg_backend_pid()",connection)) Assert.True(Convert.ToBoolean(await command.ExecuteScalarAsync()));
        Assert.True(await pending);Assert.Equal(NotificationSignal.Reconnecting,events.Current);
        while(await events.MoveNextAsync()&&events.Current!=NotificationSignal.Ready){}
        Assert.Equal(NotificationSignal.Ready,events.Current);
    }
}
public sealed class NotificationBrokerTests
{
    [Fact]
    public async Task Signals_are_recipient_scoped_coalesced_and_cancelled_subscribers_can_reconnect()
    {
        var broker=new NotificationEventBroker();broker.Connection(true);var a=Guid.NewGuid();var b=Guid.NewGuid();
        using var lifetime=new CancellationTokenSource(TimeSpan.FromSeconds(5));
        await using(var events=broker.Subscribe(a,lifetime.Token).GetAsyncEnumerator(lifetime.Token)) {
            Assert.True(await events.MoveNextAsync());Assert.Equal(NotificationSignal.Ready,events.Current);
            await using var other=broker.Subscribe(b,lifetime.Token).GetAsyncEnumerator(lifetime.Token);
            Assert.True(await other.MoveNextAsync());Assert.Equal(NotificationSignal.Ready,other.Current);
            var privateRead=events.MoveNextAsync().AsTask();broker.Changed(b);
            Assert.True(await other.MoveNextAsync());Assert.Equal(NotificationSignal.Changed,other.Current);
            await Assert.ThrowsAsync<TimeoutException>(()=>privateRead.WaitAsync(TimeSpan.FromMilliseconds(100)));
            broker.Changed(a);Assert.True(await privateRead);Assert.Equal(NotificationSignal.Changed,events.Current);
            broker.Connection(false);
            Assert.True(await events.MoveNextAsync());Assert.Equal(NotificationSignal.Reconnecting,events.Current);
            for(var i=0;i<1000;i++)broker.Changed(a);
            Assert.True(await events.MoveNextAsync());Assert.Equal(NotificationSignal.Changed,events.Current);
            var pending=events.MoveNextAsync().AsTask();lifetime.Cancel();await Assert.ThrowsAnyAsync<OperationCanceledException>(()=>pending);
        }
        using var reconnect=new CancellationTokenSource(TimeSpan.FromSeconds(2));
        await using var next=broker.Subscribe(a,reconnect.Token).GetAsyncEnumerator(reconnect.Token);broker.Connection(true);
        Assert.True(await next.MoveNextAsync());Assert.Equal(NotificationSignal.Ready,next.Current);
    }
}
