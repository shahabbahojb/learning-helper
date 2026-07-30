namespace KnowledgeBase.Application.Common;

public sealed record PagedResult<T>(IReadOnlyList<T> Items, int Page, int PageSize, int TotalCount);

public sealed class ResourceNotFoundException(string message) : Exception(message);

public sealed class ResourceConflictException(string message, long? currentVersion = null) : Exception(message)
{
    public long? CurrentVersion { get; } = currentVersion;
}
