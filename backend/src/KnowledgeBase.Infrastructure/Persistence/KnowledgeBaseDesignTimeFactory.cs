using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace KnowledgeBase.Infrastructure.Persistence;

public sealed class KnowledgeBaseDesignTimeFactory : IDesignTimeDbContextFactory<KnowledgeBaseDbContext>
{
    public KnowledgeBaseDbContext CreateDbContext(string[] args)
    {
        var connectionString = Environment.GetEnvironmentVariable("ConnectionStrings__KnowledgeBase")
            ?? "Host=localhost;Port=5432;Database=learning_helper;Username=learning_helper;Password=change-me";
        var options = new DbContextOptionsBuilder<KnowledgeBaseDbContext>().UseNpgsql(connectionString).Options;
        return new KnowledgeBaseDbContext(options);
    }
}
