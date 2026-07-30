using KnowledgeBase.Application.Common;
using KnowledgeBase.Application.Topics;
using KnowledgeBase.Domain.Topics;
using KnowledgeBase.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace KnowledgeBase.Infrastructure.Topics;

internal sealed class TaxonomyService(KnowledgeBaseDbContext db) : ITaxonomyService
{
    public async Task<IReadOnlyList<CategoryDto>> ListCategoriesAsync(Guid userId, CancellationToken cancellationToken) =>
        await db.Categories.AsNoTracking().Where(x => x.UserId == userId)
            .OrderBy(x => x.SortOrder).ThenBy(x => x.Name)
            .Select(x => new CategoryDto(x.Id, x.Name, x.Slug, x.Icon, x.Color, x.ParentId,
                db.Topics.Count(topic => topic.UserId == userId && topic.CategoryId == x.Id)))
            .ToListAsync(cancellationToken);

    public async Task<CategoryDto> CreateCategoryAsync(Guid userId, SaveCategoryRequest request, CancellationToken cancellationToken)
    {
        await ValidateParentAsync(userId, null, request.ParentId, cancellationToken);
        var normalized = TextNormalizer.NormalizeForSearch(request.Name);
        await EnsureCategoryNameAvailableAsync(userId, null, request.ParentId, normalized, cancellationToken);
        var category = Category.Create(userId, request.Name, normalized, TextNormalizer.Slugify(request.Name), request.ParentId, request.Icon, request.Color);
        db.Categories.Add(category);
        await db.SaveChangesAsync(cancellationToken);
        return new CategoryDto(category.Id, category.Name, category.Slug, category.Icon, category.Color, category.ParentId, 0);
    }

    public async Task<CategoryDto> UpdateCategoryAsync(Guid userId, Guid id, SaveCategoryRequest request, CancellationToken cancellationToken)
    {
        var category = await db.Categories.SingleOrDefaultAsync(x => x.UserId == userId && x.Id == id, cancellationToken)
            ?? throw new ResourceNotFoundException("Category not found.");
        await ValidateParentAsync(userId, id, request.ParentId, cancellationToken);
        var normalized = TextNormalizer.NormalizeForSearch(request.Name);
        await EnsureCategoryNameAvailableAsync(userId, id, request.ParentId, normalized, cancellationToken);
        category.Update(request.Name, normalized, TextNormalizer.Slugify(request.Name), request.ParentId, request.Icon, request.Color);
        await db.SaveChangesAsync(cancellationToken);
        var count = await db.Topics.CountAsync(x => x.UserId == userId && x.CategoryId == id, cancellationToken);
        return new CategoryDto(category.Id, category.Name, category.Slug, category.Icon, category.Color, category.ParentId, count);
    }

    public async Task<IReadOnlyList<TagDto>> ListTagsAsync(Guid userId, CancellationToken cancellationToken) =>
        await db.Tags.AsNoTracking().Where(x => x.UserId == userId).OrderBy(x => x.Name)
            .Select(x => new TagDto(x.Id, x.Name, x.Color, db.TopicTags.Count(link => link.TagId == x.Id)))
            .ToListAsync(cancellationToken);

    public async Task<TagDto> CreateTagAsync(Guid userId, SaveTagRequest request, CancellationToken cancellationToken)
    {
        var normalized = TextNormalizer.NormalizeForSearch(request.Name);
        if (await db.Tags.AnyAsync(x => x.UserId == userId && x.NormalizedName == normalized, cancellationToken))
            throw new ResourceConflictException("A tag with this name already exists.");
        var tag = Tag.Create(userId, request.Name, normalized, request.Color);
        db.Tags.Add(tag);
        await db.SaveChangesAsync(cancellationToken);
        return new TagDto(tag.Id, tag.Name, tag.Color);
    }

    public async Task<TagDto> UpdateTagAsync(Guid userId, Guid id, SaveTagRequest request, CancellationToken cancellationToken)
    {
        var tag = await db.Tags.SingleOrDefaultAsync(x => x.UserId == userId && x.Id == id, cancellationToken)
            ?? throw new ResourceNotFoundException("Tag not found.");
        var normalized = TextNormalizer.NormalizeForSearch(request.Name);
        if (await db.Tags.AnyAsync(x => x.UserId == userId && x.Id != id && x.NormalizedName == normalized, cancellationToken))
            throw new ResourceConflictException("A tag with this name already exists.");
        tag.Update(request.Name, normalized, request.Color);
        await db.SaveChangesAsync(cancellationToken);
        var count = await db.TopicTags.CountAsync(x => x.TagId == id, cancellationToken);
        return new TagDto(tag.Id, tag.Name, tag.Color, count);
    }

    private async Task EnsureCategoryNameAvailableAsync(Guid userId, Guid? id, Guid? parentId, string normalized, CancellationToken cancellationToken)
    {
        if (await db.Categories.AnyAsync(x => x.UserId == userId && x.Id != id && x.ParentId == parentId && x.NormalizedName == normalized, cancellationToken))
            throw new ResourceConflictException("A category with this name already exists here.");
    }

    private async Task ValidateParentAsync(Guid userId, Guid? id, Guid? parentId, CancellationToken cancellationToken)
    {
        if (parentId is null) return;
        if (parentId == id) throw new ArgumentException("A category cannot be its own parent.");
        var parent = await db.Categories.AsNoTracking().SingleOrDefaultAsync(x => x.UserId == userId && x.Id == parentId, cancellationToken)
            ?? throw new ArgumentException("The selected parent category does not exist.");
        var cursor = parent.ParentId;
        while (cursor is not null)
        {
            if (cursor == id) throw new ArgumentException("Category nesting cannot contain a cycle.");
            cursor = await db.Categories.AsNoTracking().Where(x => x.UserId == userId && x.Id == cursor).Select(x => x.ParentId).SingleOrDefaultAsync(cancellationToken);
        }
    }
}
