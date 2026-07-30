using KnowledgeBase.Domain.Common;

namespace KnowledgeBase.Domain.Topics;

public sealed class Topic : OwnedEntity
{
    private readonly List<TopicTag> _topicTags = [];

    private Topic() { }

    public string Title { get; private set; } = string.Empty;
    public string NormalizedTitle { get; private set; } = string.Empty;
    public string Slug { get; private set; } = string.Empty;
    public string Icon { get; private set; } = "📘";
    public Guid? CategoryId { get; private set; }
    public Category? Category { get; private set; }
    public TopicPriority Priority { get; private set; } = TopicPriority.Medium;
    public TopicStatus Status { get; private set; } = TopicStatus.Inbox;
    public TopicType Type { get; private set; } = TopicType.Concept;
    public ContentLanguage Language { get; private set; }
    public short Confidence { get; private set; } = 3;
    public short Difficulty { get; private set; } = 3;
    public string Summary { get; private set; } = string.Empty;
    public string CommonMistakes { get; private set; } = string.Empty;
    public string DocumentJson { get; private set; } = "{\"type\":\"doc\",\"content\":[]}";
    public string SearchableText { get; private set; } = string.Empty;
    public string SourceLinksJson { get; private set; } = "[]";
    public bool IsPinned { get; private set; }
    public DateTimeOffset? LastReviewedAt { get; private set; }
    public DateTimeOffset? NextReviewAt { get; private set; }
    public int ReviewCount { get; private set; }
    public int ReviewIntervalRung { get; private set; } = 1;
    public int? EstimatedReviewMinutes { get; private set; }
    public long Version { get; private set; } = 1;
    public IReadOnlyCollection<TopicTag> TopicTags => _topicTags;

    public static Topic Create(Guid userId, string title, string normalizedTitle, string slug)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(title);
        return new Topic
        {
            UserId = userId,
            Title = title.Trim(),
            NormalizedTitle = normalizedTitle,
            Slug = slug
        };
    }

    public void Update(
        string title,
        string normalizedTitle,
        string slug,
        string documentJson,
        string searchableText,
        ContentLanguage language,
        Guid? categoryId,
        IEnumerable<Guid> tagIds,
        TopicPriority priority,
        TopicStatus status,
        TopicType type,
        short confidence,
        short difficulty,
        string summary,
        string commonMistakes,
        bool isPinned)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(title);
        if (confidence is < 1 or > 5) throw new ArgumentOutOfRangeException(nameof(confidence));
        if (difficulty is < 1 or > 5) throw new ArgumentOutOfRangeException(nameof(difficulty));

        Title = title.Trim();
        NormalizedTitle = normalizedTitle;
        Slug = slug;
        DocumentJson = documentJson;
        SearchableText = searchableText;
        Language = language;
        CategoryId = categoryId;
        Priority = priority;
        Status = status;
        Type = type;
        Confidence = confidence;
        Difficulty = difficulty;
        Summary = summary.Trim();
        CommonMistakes = commonMistakes.Trim();
        IsPinned = isPinned;

        var requested = tagIds.Distinct().ToHashSet();
        _topicTags.RemoveAll(link => !requested.Contains(link.TagId));
        var existing = _topicTags.Select(link => link.TagId).ToHashSet();
        _topicTags.AddRange(requested.Except(existing).Select(tagId => new TopicTag(Id, tagId)));

        Version++;
        Touch();
    }

    public void Archive()
    {
        Status = TopicStatus.Archived;
        DeletedAt = DateTimeOffset.UtcNow;
        Version++;
        Touch();
    }

    public void Restore()
    {
        DeletedAt = null;
        Status = TopicStatus.Inbox;
        Version++;
        Touch();
    }
}

public sealed class TopicTag
{
    private TopicTag() { }
    public TopicTag(Guid topicId, Guid tagId) => (TopicId, TagId) = (topicId, tagId);
    public Guid TopicId { get; private set; }
    public Topic Topic { get; private set; } = null!;
    public Guid TagId { get; private set; }
    public Tag Tag { get; private set; } = null!;
}
