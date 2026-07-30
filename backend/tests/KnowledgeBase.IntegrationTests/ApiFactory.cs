using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using KnowledgeBase.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Testcontainers.PostgreSql;

namespace KnowledgeBase.IntegrationTests;

public sealed class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly PostgreSqlContainer _postgres = new PostgreSqlBuilder("postgres:17-alpine")
        .WithDatabase("learning_helper_tests")
        .WithUsername("postgres")
        .WithPassword("postgres-tests")
        .Build();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");
        builder.UseSetting("ConnectionStrings:KnowledgeBase", _postgres.GetConnectionString());
        builder.UseSetting("OwnerSetupToken", "integration-setup-token");
        builder.UseSetting("ApplyMigrations", "true");
        builder.ConfigureServices(services =>
        {
            services.RemoveAll<DbContextOptions<KnowledgeBaseDbContext>>();
            services.RemoveAll<IDbContextOptionsConfiguration<KnowledgeBaseDbContext>>();
            services.RemoveAll<KnowledgeBaseDbContext>();
            services.AddDbContext<KnowledgeBaseDbContext>(options => options.UseNpgsql(_postgres.GetConnectionString()));
        });
    }

    Task IAsyncLifetime.InitializeAsync() => _postgres.StartAsync();
    async Task IAsyncLifetime.DisposeAsync()
    {
        await _postgres.DisposeAsync();
        Dispose();
    }
}
