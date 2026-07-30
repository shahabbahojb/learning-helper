using KnowledgeBase.Application.Topics;
using KnowledgeBase.Infrastructure.Identity;
using KnowledgeBase.Infrastructure.Persistence;
using KnowledgeBase.Infrastructure.Topics;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace KnowledgeBase.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("KnowledgeBase")
            ?? throw new InvalidOperationException("ConnectionStrings:KnowledgeBase is required.");

        services.AddDbContext<KnowledgeBaseDbContext>(options => options.UseNpgsql(connectionString));
        services.AddIdentityCore<ApplicationUser>(options =>
            {
                options.User.RequireUniqueEmail = true;
                options.Password.RequiredLength = 12;
                options.Password.RequireDigit = true;
                options.Password.RequireUppercase = false;
                options.Password.RequireLowercase = true;
                options.Password.RequireNonAlphanumeric = false;
                options.Lockout.MaxFailedAccessAttempts = 5;
                options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
            })
            .AddEntityFrameworkStores<KnowledgeBaseDbContext>()
            .AddSignInManager()
            .AddDefaultTokenProviders();

        services.AddScoped<ITopicService, TopicService>();
        services.AddScoped<ITaxonomyService, TaxonomyService>();
        services.AddHealthChecks().AddDbContextCheck<KnowledgeBaseDbContext>("postgresql");
        return services;
    }
}
