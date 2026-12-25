namespace BuzzUp.Application;

/// <summary>Quotas backed by stored data, so they survive a restart.</summary>
public sealed record UsageLimits(int PostsPerDay = 100, int FilesPerDay = 30, long BytesPerDay = 300L << 20,
    long BytesPerAccount = 1L << 30, long StorageBytes = 3L << 30, long MinimumFreeBytes = 512L << 20);
