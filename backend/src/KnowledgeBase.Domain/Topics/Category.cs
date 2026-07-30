using KnowledgeBase.Domain.Common;

namespace KnowledgeBase.Domain.Topics;

public sealed class Category : OwnedEntity
{
    private Category() { }

    public string Name { get; private set; } = string.Empty;
    public string NormalizedName { get; private set; } = string.Empty;
    public string Slug { get; private set; } = string.Empty;
    public string Icon { get; private set; } = "📁";
    public string Color { get; private set; } = "indigo";
    public Guid? ParentId { get; private set; }
    public Category? Parent { get; private set; }
    public int SortOrder { get; private set; }

    public static Category Create(Guid userId, string name, string normalizedName, string slug, Guid? parentId, string icon, string color) =>
        new()
        {
            UserId = userId,
            Name = name.Trim(),
            NormalizedName = normalizedName,
            Slug = slug,
            ParentId = parentId,
            Icon = string.IsNullOrWhiteSpace(icon) ? "📁" : icon.Trim(),
            Color = color
        };

    public void Update(string name, string normalizedName, string slug, Guid? parentId, string icon, string color)
    {
        Name = name.Trim();
        NormalizedName = normalizedName;
        Slug = slug;
        ParentId = parentId;
        Icon = string.IsNullOrWhiteSpace(icon) ? "📁" : icon.Trim();
        Color = color;
        Touch();
    }
}
