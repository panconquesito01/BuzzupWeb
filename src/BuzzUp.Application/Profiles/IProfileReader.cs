namespace BuzzUp.Application;
public sealed record PeoplePage(IReadOnlyList<PublicProfile> Items,int? NextOffset);
public interface IProfileReader
{
 Task<PeoplePage> PeopleAsync(string username,string kind,Guid? viewer,int offset,string? query,CancellationToken ct);
 Task<FeedPage> PostsAsync(string username,string tab,Guid? viewer,string? cursor,CancellationToken ct);
}
