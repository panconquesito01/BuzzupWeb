using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Npgsql;
namespace BuzzUp.Infrastructure.Notifications;
public sealed class PostgresNotificationListener(IConfiguration config,NotificationEventBroker broker,ILogger<PostgresNotificationListener> logger):BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var failures=0;
        while(!stoppingToken.IsCancellationRequested) {
            try {
                var options=new NpgsqlConnectionStringBuilder(config.GetConnectionString("BuzzUp")){Pooling=false,KeepAlive=15,ApplicationName="BuzzUp activity listener"};
                await using var connection=new NpgsqlConnection(options.ConnectionString);
                connection.Notification+=(_,e)=>{if(e.Channel=="buzzup_activity"&&Guid.TryParse(e.Payload,out var account))broker.Changed(account);};
                await connection.OpenAsync(stoppingToken);
                await using(var command=new NpgsqlCommand("LISTEN buzzup_activity",connection))await command.ExecuteNonQueryAsync(stoppingToken);
                failures=0;broker.Connection(true);
                while(!stoppingToken.IsCancellationRequested)await connection.WaitAsync(stoppingToken);
            }
            catch(OperationCanceledException)when(stoppingToken.IsCancellationRequested){break;}
            catch(Exception error)when(error is NpgsqlException or System.IO.IOException or TimeoutException) {
                broker.Connection(false);failures=Math.Min(failures+1,5);
                logger.LogWarning("Activity listener disconnected ({ErrorType}); reconnecting.",error.GetType().Name);
                try{await Task.Delay(TimeSpan.FromSeconds(Math.Min(15,1<<failures)),stoppingToken);}catch(OperationCanceledException){break;}
            }
            finally {broker.Connection(false);}
        }
    }
}
