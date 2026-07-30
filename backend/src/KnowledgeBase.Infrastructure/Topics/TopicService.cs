using System.Text.Json;
using KnowledgeBase.Application.Common;
using KnowledgeBase.Application.Topics;
using KnowledgeBase.Domain.Topics;
using KnowledgeBase.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace KnowledgeBase.Infrastructure.Topics;

internal sealed class TopicService(KnowledgeBaseDbContext db) : ITopicService
{
    public async Task<PagedResult<TopicListItem>> ListAsync(Guid userId, TopicQuery query, CancellationToken cancellationToken)
    {
        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);
        var topics = db.Topics.AsNoTracking().Where(x => x.UserId == userId);

        if (query.Status is not null) topics = topics.Where(x => x.Status == query.Status);
        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var search = TextNormalizer.NormalizeForSearch(query.Search);
            topics = topics.Where(x => x.NormalizedTitle.Contains(search) || x.SearchableText.Contains(search));
        }

        var total = await topics.CountAsync(cancellationToken);
        var items = await topics
            .OrderByDescending(x => x.IsPinned)
            .ThenByDescending(x => x.UpdatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(x => new TopicListItem(
                x.Id, x.Title, x.Slug, x.Icon, x.Status, x.Priority, x.Confidence, x.UpdatedAt,
                x.Category == null ? null : x.Category.Name,
                x.TopicTags.Select(link => new TagDto(link.Tag.Id, link.Tag.Name, link.Tag.Color)).ToList(),
                x.Version))
            .ToListAsync(cancellationToken);

        return new PagedResult<TopicListItem>(items, page, pageSize, total);
    }

    public async Task<PagedResult<TopicListItem>> ListArchivedAsync(Guid userId, int page, int pageSize, CancellationToken cancellationToken)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var topics = db.Topics.IgnoreQueryFilters().AsNoTracking()
            .Where(x => x.UserId == userId && x.DeletedAt != null);
        var total = await topics.CountAsync(cancellationToken);
        var items = await topics.OrderByDescending(x => x.DeletedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(x => new TopicListItem(
                x.Id, x.Title, x.Slug, x.Icon, x.Status, x.Priority, x.Confidence, x.UpdatedAt,
                x.Category == null ? null : x.Category.Name,
                x.TopicTags.Select(link => new TagDto(link.Tag.Id, link.Tag.Name, link.Tag.Color)).ToList(),
                x.Version))
            .ToListAsync(cancellationToken);
        return new PagedResult<TopicListItem>(items, page, pageSize, total);
    }

    public async Task<TopicDetails> GetAsync(Guid userId, Guid id, CancellationToken cancellationToken)
    {
        var topic = await TopicQuery(userId).AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, cancellationToken)
            ?? throw new ResourceNotFoundException("Topic not found.");
        return Map(topic);
    }

    public async Task<TopicDetails> CreateAsync(Guid userId, CreateTopicRequest request, CancellationToken cancellationToken)
    {
        await ValidateOwnershipAsync(userId, request.CategoryId, request.TagIds ?? [], cancellationToken);
        var normalized = TextNormalizer.NormalizeForSearch(request.Title);
        var slug = await UniqueSlugAsync(userId, TextNormalizer.Slugify(request.Title), cancellationToken);
        var topic = Topic.Create(userId, request.Title, normalized, slug);
        var defaultDocument = JsonSerializer.Serialize(new
        {
            type = "doc",
            content = new[] { new { type = "paragraph", attrs = new { blockId = Guid.CreateVersion7(), direction = "auto" } } }
        });
        topic.Update(request.Title, normalized, slug, defaultDocument, string.Empty, ContentLanguage.Unknown,
            request.CategoryId, request.TagIds ?? [], TopicPriority.Medium, TopicStatus.Inbox,
            TopicType.Concept, 3, 3, string.Empty, string.Empty, false);
        db.Topics.Add(topic);
        await db.SaveChangesAsync(cancellationToken);
        return await GetAsync(userId, topic.Id, cancellationToken);
    }

    public async Task<TopicDetails> SaveAsync(Guid userId, Guid id, long expectedVersion, SaveTopicRequest request, CancellationToken cancellationToken)
    {
        var topic = await TopicQuery(userId).SingleOrDefaultAsync(x => x.Id == id, cancellationToken)
            ?? throw new ResourceNotFoundException("Topic not found.");
        if (topic.Version != expectedVersion)
            throw new ResourceConflictException("This topic changed in another session.", topic.Version);

        await ValidateOwnershipAsync(userId, request.CategoryId, request.TagIds, cancellationToken);
        string text;
        ContentLanguage language;
        try { (text, language) = TextNormalizer.ExtractDocument(request.DocumentJson); }
        catch (JsonException exception) { throw new ArgumentException("The editor document is invalid.", nameof(request.DocumentJson), exception); }

        var normalizedTitle = TextNormalizer.NormalizeForSearch(request.Title);
        var searchable = TextNormalizer.NormalizeForSearch($"{request.Title} {request.Summary} {request.CommonMistakes} {text}");
        topic.Update(request.Title, normalizedTitle, topic.Slug, request.DocumentJson, searchable, language,
            request.CategoryId, request.TagIds, request.Priority, request.Status, request.Type,
            request.Confidence, request.Difficulty, request.Summary, request.CommonMistakes, request.IsPinned);

        try { await db.SaveChangesAsync(cancellationToken); }
        catch (DbUpdateConcurrencyException) { throw new ResourceConflictException("This topic changed in another session."); }
        return await GetAsync(userId, id, cancellationToken);
    }

    public async Task ArchiveAsync(Guid userId, Guid id, long expectedVersion, CancellationToken cancellationToken)
    {
        var topic = await db.Topics.SingleOrDefaultAsync(x => x.UserId == userId && x.Id == id, cancellationToken)
            ?? throw new ResourceNotFoundException("Topic not found.");
        if (topic.Version != expectedVersion) throw new ResourceConflictException("This topic changed in another session.", topic.Version);
        topic.Archive();
        await db.SaveChangesAsync(cancellationToken);
    }

    public async Task<TopicDetails> RestoreAsync(Guid userId, Guid id, long expectedVersion, CancellationToken cancellationToken)
    {
        var topic = await db.Topics.IgnoreQueryFilters()
            .Include(x => x.TopicTags).ThenInclude(x => x.Tag)
            .Include(x => x.Category)
            .SingleOrDefaultAsync(x => x.UserId == userId && x.Id == id && x.DeletedAt != null, cancellationToken)
            ?? throw new ResourceNotFoundException("Archived topic not found.");
        if (topic.Version != expectedVersion)
            throw new ResourceConflictException("This topic changed in another session.", topic.Version);

        topic.Restore();
        await db.SaveChangesAsync(cancellationToken);
        return Map(topic);
    }

    private IQueryable<Topic> TopicQuery(Guid userId) => db.Topics
        .Include(x => x.TopicTags).ThenInclude(x => x.Tag)
        .Include(x => x.Category)
        .Where(x => x.UserId == userId);

    private async Task ValidateOwnershipAsync(Guid userId, Guid? categoryId, IEnumerable<Guid> tagIds, CancellationToken cancellationToken)
    {
        if (categoryId is not null && !await db.Categories.AnyAsync(x => x.Id == categoryId && x.UserId == userId, cancellationToken))
            throw new ArgumentException("The selected category does not exist.");

        var requestedTags = tagIds.Distinct().ToArray();
        if (requestedTags.Length > 0)
        {
            var ownedCount = await db.Tags.CountAsync(x => x.UserId == userId && requestedTags.Contains(x.Id), cancellationToken);
            if (ownedCount != requestedTags.Length) throw new ArgumentException("One or more selected tags do not exist.");
        }
    }

    private async Task<string> UniqueSlugAsync(Guid userId, string baseSlug, CancellationToken cancellationToken)
    {
        var slug = baseSlug;
        var suffix = 2;
        while (await db.Topics.IgnoreQueryFilters().AnyAsync(x => x.UserId == userId && x.Slug == slug, cancellationToken))
            slug = $"{baseSlug}-{suffix++}";
        return slug;
    }

    private static TopicDetails Map(Topic topic) => new(
        topic.Id, topic.Title, topic.Slug, topic.Icon, topic.DocumentJson, topic.Summary, topic.CommonMistakes,
        topic.CategoryId, topic.TopicTags.Select(x => x.TagId).ToList(), topic.Priority, topic.Status,
        topic.Type, topic.Confidence, topic.Difficulty, topic.IsPinned, topic.Language,
        topic.CreatedAt, topic.UpdatedAt, topic.Version);
}
