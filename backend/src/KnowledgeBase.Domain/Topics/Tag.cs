using KnowledgeBase.Domain.Common;

namespace KnowledgeBase.Domain.Topics;

public sealed class Tag : OwnedEntity
{
    private Tag() { }

    public string Name { get; private set; } = string.Empty;
    public string NormalizedName { get; private set; } = string.Empty;
    public string Color { get; private set; } = "slate";

    public static Tag Create(Guid userId, string name, string normalizedName, string color) =>
        new() { UserId = userId, Name = name.Trim(), NormalizedName = normalizedName, Color = color };

    public void Update(string name, string normalizedName, string color)
    {
        Name = name.Trim();
        NormalizedName = normalizedName;
        Color = color;
        Touch();
    }
}
