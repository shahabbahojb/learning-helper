using KnowledgeBase.Domain.Topics;
using KnowledgeBase.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using NpgsqlTypes;

namespace KnowledgeBase.Infrastructure.Persistence;

public sealed class KnowledgeBaseDbContext(DbContextOptions<KnowledgeBaseDbContext> options)
    : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>(options)
{
    public DbSet<Topic> Topics => Set<Topic>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Tag> Tags => Set<Tag>();
    public DbSet<TopicTag> TopicTags => Set<TopicTag>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.HasPostgresExtension("pg_trgm");

        builder.Entity<Topic>(entity =>
        {
            entity.ToTable("Topics");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Title).HasMaxLength(180).IsRequired();
            entity.Property(x => x.NormalizedTitle).HasMaxLength(180).IsRequired();
            entity.Property(x => x.Slug).HasMaxLength(220).IsRequired();
            entity.Property(x => x.Icon).HasMaxLength(16);
            entity.Property(x => x.Summary).HasMaxLength(2_000);
            entity.Property(x => x.CommonMistakes).HasMaxLength(4_000);
            entity.Property(x => x.DocumentJson).HasColumnType("jsonb");
            entity.Property(x => x.SourceLinksJson).HasColumnType("jsonb");
            entity.Property(x => x.SearchableText).HasColumnType("text");
            entity.Property(x => x.Priority).HasConversion<string>().HasMaxLength(16);
            entity.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            entity.Property(x => x.Type).HasConversion<string>().HasMaxLength(32);
            entity.Property(x => x.Language).HasConversion<string>().HasMaxLength(16);
            entity.Property(x => x.Version).IsConcurrencyToken();
            entity.HasIndex(x => new { x.UserId, x.Slug }).IsUnique();
            entity.HasIndex(x => new { x.UserId, x.Status, x.NextReviewAt });
            entity.HasIndex(x => new { x.UserId, x.UpdatedAt });
            entity.Property<NpgsqlTsVector>("SearchVector")
                .HasColumnType("tsvector")
                .HasComputedColumnSql("to_tsvector('simple', coalesce(\"SearchableText\", ''))", stored: true);
            entity.HasIndex("SearchVector").HasMethod("GIN");
            entity.HasIndex(x => x.NormalizedTitle).HasMethod("GIN").HasOperators("gin_trgm_ops");
            entity.HasQueryFilter(x => x.DeletedAt == null);
            entity.HasOne<ApplicationUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.Category).WithMany().HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.SetNull);
            entity.Navigation(x => x.TopicTags).UsePropertyAccessMode(PropertyAccessMode.Field);
        });

        builder.Entity<Category>(entity =>
        {
            entity.ToTable("Categories");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Name).HasMaxLength(80).IsRequired();
            entity.Property(x => x.NormalizedName).HasMaxLength(80).IsRequired();
            entity.Property(x => x.Slug).HasMaxLength(100).IsRequired();
            entity.Property(x => x.Icon).HasMaxLength(16);
            entity.Property(x => x.Color).HasMaxLength(16);
            entity.HasIndex(x => new { x.UserId, x.ParentId, x.NormalizedName }).IsUnique().AreNullsDistinct(false);
            entity.HasQueryFilter(x => x.DeletedAt == null);
            entity.HasOne<ApplicationUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.Parent).WithMany().HasForeignKey(x => x.ParentId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Tag>(entity =>
        {
            entity.ToTable("Tags");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Name).HasMaxLength(50).IsRequired();
            entity.Property(x => x.NormalizedName).HasMaxLength(50).IsRequired();
            entity.Property(x => x.Color).HasMaxLength(16);
            entity.HasIndex(x => new { x.UserId, x.NormalizedName }).IsUnique();
            entity.HasQueryFilter(x => x.DeletedAt == null);
            entity.HasOne<ApplicationUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<TopicTag>(entity =>
        {
            entity.ToTable("TopicTags");
            entity.HasKey(x => new { x.TopicId, x.TagId });
            entity.HasQueryFilter(x => x.Topic.DeletedAt == null && x.Tag.DeletedAt == null);
            entity.HasOne(x => x.Topic).WithMany(x => x.TopicTags).HasForeignKey(x => x.TopicId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.Tag).WithMany().HasForeignKey(x => x.TagId).OnDelete(DeleteBehavior.Cascade);
        });
    }
}
