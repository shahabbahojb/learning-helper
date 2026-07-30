using FluentValidation;

namespace KnowledgeBase.Application.Topics;

public sealed record CategoryDto(Guid Id, string Name, string Slug, string Icon, string Color, Guid? ParentId, int TopicCount);
public sealed record TagDto(Guid Id, string Name, string Color, int TopicCount = 0);
public sealed record SaveCategoryRequest(string Name, Guid? ParentId, string Icon = "📁", string Color = "indigo");
public sealed record SaveTagRequest(string Name, string Color = "slate");

public interface ITaxonomyService
{
    Task<IReadOnlyList<CategoryDto>> ListCategoriesAsync(Guid userId, CancellationToken cancellationToken);
    Task<CategoryDto> CreateCategoryAsync(Guid userId, SaveCategoryRequest request, CancellationToken cancellationToken);
    Task<CategoryDto> UpdateCategoryAsync(Guid userId, Guid id, SaveCategoryRequest request, CancellationToken cancellationToken);
    Task<IReadOnlyList<TagDto>> ListTagsAsync(Guid userId, CancellationToken cancellationToken);
    Task<TagDto> CreateTagAsync(Guid userId, SaveTagRequest request, CancellationToken cancellationToken);
    Task<TagDto> UpdateTagAsync(Guid userId, Guid id, SaveTagRequest request, CancellationToken cancellationToken);
}

public sealed class SaveCategoryRequestValidator : AbstractValidator<SaveCategoryRequest>
{
    private static readonly string[] Colors = ["slate", "indigo", "cyan", "emerald", "amber", "rose", "violet"];
    public SaveCategoryRequestValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(80);
        RuleFor(x => x.Icon).MaximumLength(16);
        RuleFor(x => x.Color).Must(Colors.Contains).WithMessage("Choose a supported category color.");
    }
}

public sealed class SaveTagRequestValidator : AbstractValidator<SaveTagRequest>
{
    private static readonly string[] Colors = ["slate", "indigo", "cyan", "emerald", "amber", "rose", "violet"];
    public SaveTagRequestValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Color).Must(Colors.Contains).WithMessage("Choose a supported tag color.");
    }
}
