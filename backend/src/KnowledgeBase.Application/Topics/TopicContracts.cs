using FluentValidation;
using KnowledgeBase.Application.Common;
using KnowledgeBase.Domain.Topics;

namespace KnowledgeBase.Application.Topics;

public sealed record TopicListItem(
    Guid Id,
    string Title,
    string Slug,
    string Icon,
    TopicStatus Status,
    TopicPriority Priority,
    short Confidence,
    DateTimeOffset UpdatedAt,
    string? CategoryName,
    IReadOnlyList<TagDto> Tags,
    long Version);

public sealed record TopicDetails(
    Guid Id,
    string Title,
    string Slug,
    string Icon,
    string DocumentJson,
    string Summary,
    string CommonMistakes,
    Guid? CategoryId,
    IReadOnlyList<Guid> TagIds,
    TopicPriority Priority,
    TopicStatus Status,
    TopicType Type,
    short Confidence,
    short Difficulty,
    bool IsPinned,
    ContentLanguage Language,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt,
    long Version);

public sealed record CreateTopicRequest(string Title, Guid? CategoryId = null, IReadOnlyList<Guid>? TagIds = null);

public sealed record SaveTopicRequest(
    string Title,
    string DocumentJson,
    string Summary,
    string CommonMistakes,
    Guid? CategoryId,
    IReadOnlyList<Guid> TagIds,
    TopicPriority Priority,
    TopicStatus Status,
    TopicType Type,
    short Confidence,
    short Difficulty,
    bool IsPinned);

public sealed record TopicQuery(int Page = 1, int PageSize = 30, string? Search = null, TopicStatus? Status = null);

public interface ITopicService
{
    Task<PagedResult<TopicListItem>> ListAsync(Guid userId, TopicQuery query, CancellationToken cancellationToken);
    Task<PagedResult<TopicListItem>> ListArchivedAsync(Guid userId, int page, int pageSize, CancellationToken cancellationToken);
    Task<TopicDetails> GetAsync(Guid userId, Guid id, CancellationToken cancellationToken);
    Task<TopicDetails> CreateAsync(Guid userId, CreateTopicRequest request, CancellationToken cancellationToken);
    Task<TopicDetails> SaveAsync(Guid userId, Guid id, long expectedVersion, SaveTopicRequest request, CancellationToken cancellationToken);
    Task ArchiveAsync(Guid userId, Guid id, long expectedVersion, CancellationToken cancellationToken);
    Task<TopicDetails> RestoreAsync(Guid userId, Guid id, long expectedVersion, CancellationToken cancellationToken);
}

public sealed class CreateTopicRequestValidator : AbstractValidator<CreateTopicRequest>
{
    public CreateTopicRequestValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MaximumLength(180);
        RuleFor(x => x.TagIds).Must(tags => tags is null || tags.Distinct().Count() <= 30)
            .WithMessage("A topic can have at most 30 distinct tags.");
    }
}

public sealed class SaveTopicRequestValidator : AbstractValidator<SaveTopicRequest>
{
    public SaveTopicRequestValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MaximumLength(180);
        RuleFor(x => x.DocumentJson).NotEmpty().MaximumLength(2_000_000);
        RuleFor(x => x.Summary).MaximumLength(2_000);
        RuleFor(x => x.CommonMistakes).MaximumLength(4_000);
        RuleFor(x => x.Confidence).InclusiveBetween((short)1, (short)5);
        RuleFor(x => x.Difficulty).InclusiveBetween((short)1, (short)5);
        RuleFor(x => x.TagIds).NotNull().Must(tags => tags.Distinct().Count() <= 30)
            .WithMessage("A topic can have at most 30 distinct tags.");
    }
}
