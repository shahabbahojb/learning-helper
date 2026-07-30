using Microsoft.AspNetCore.Identity;

namespace KnowledgeBase.Infrastructure.Identity;

public sealed class ApplicationUser : IdentityUser<Guid>
{
    public string DisplayName { get; set; } = string.Empty;
    public string Locale { get; set; } = "en";
    public string TimeZone { get; set; } = "Asia/Tehran";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? LastLoginAt { get; set; }
}
