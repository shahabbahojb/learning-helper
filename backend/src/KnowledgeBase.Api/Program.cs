using System.Text.Json.Serialization;
using System.Text.Json.Nodes;
using System.Threading.RateLimiting;
using KnowledgeBase.Api.Infrastructure;
using KnowledgeBase.Application;
using KnowledgeBase.Infrastructure;
using KnowledgeBase.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.OpenApi;

var builder = WebApplication.CreateBuilder(args);

builder.Logging.ClearProviders();
builder.Logging.AddJsonConsole(options => options.IncludeScopes = true);
builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddAuthentication(IdentityConstants.ApplicationScheme).AddIdentityCookies();
builder.Services.AddAuthorization();
builder.Services.ConfigureApplicationCookie(options =>
{
    options.Cookie.Name = builder.Environment.IsDevelopment() ? "learning-helper" : "__Host-learning-helper";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Lax;
    options.Cookie.SecurePolicy = builder.Environment.IsDevelopment() ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
    options.ExpireTimeSpan = TimeSpan.FromHours(12);
    options.SlidingExpiration = true;
    options.Events.OnRedirectToLogin = context =>
    {
        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
        return Task.CompletedTask;
    };
    options.Events.OnRedirectToAccessDenied = context =>
    {
        context.Response.StatusCode = StatusCodes.Status403Forbidden;
        return Task.CompletedTask;
    };
});
builder.Services.AddAntiforgery(options =>
{
    options.Cookie.Name = builder.Environment.IsDevelopment() ? "learning-helper-csrf" : "__Host-learning-helper-csrf";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Strict;
    options.Cookie.SecurePolicy = builder.Environment.IsDevelopment() ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
    options.HeaderName = "X-CSRF-TOKEN";
});
builder.Services.AddControllersWithViews(options => options.Filters.Add(new AutoValidateAntiforgeryTokenAttribute()))
    .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddOpenApi(options => options.AddSchemaTransformer((schema, context, _) =>
{
    if (!context.JsonTypeInfo.Type.IsEnum) return Task.CompletedTask;
    schema.Type = JsonSchemaType.String;
    schema.Format = null;
    schema.Enum = Enum.GetNames(context.JsonTypeInfo.Type)
        .Select(name => (JsonNode)JsonValue.Create(name)!)
        .ToList();
    return Task.CompletedTask;
}));
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<ApiExceptionHandler>();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("authentication", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 5, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
});

var app = builder.Build();

app.UseExceptionHandler();
app.Use(async (context, next) =>
{
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
    context.Response.Headers["X-Frame-Options"] = "DENY";
    await next();
});
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapHealthChecks("/health/live", new() { Predicate = _ => false });
app.MapHealthChecks("/health/ready");
if (app.Environment.IsDevelopment()) app.MapOpenApi();

if (builder.Configuration.GetValue("ApplyMigrations", false))
{
    await using var scope = app.Services.CreateAsyncScope();
    var db = scope.ServiceProvider.GetRequiredService<KnowledgeBaseDbContext>();
    await db.Database.MigrateAsync();
}

if (args.FirstOrDefault()?.Equals("reset-owner-password", StringComparison.OrdinalIgnoreCase) is true)
{
    var email = builder.Configuration["OWNER_RESET_EMAIL"];
    var password = builder.Configuration["OWNER_RESET_PASSWORD"];
    if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        throw new InvalidOperationException("OWNER_RESET_EMAIL and OWNER_RESET_PASSWORD are required.");

    await using var scope = app.Services.CreateAsyncScope();
    var users = scope.ServiceProvider.GetRequiredService<UserManager<KnowledgeBase.Infrastructure.Identity.ApplicationUser>>();
    var owner = await users.FindByEmailAsync(email) ?? throw new InvalidOperationException("Owner account not found.");
    var token = await users.GeneratePasswordResetTokenAsync(owner);
    var result = await users.ResetPasswordAsync(owner, token, password);
    if (!result.Succeeded)
        throw new InvalidOperationException(string.Join(" ", result.Errors.Select(error => error.Description)));
    await users.SetLockoutEndDateAsync(owner, null);
    Console.WriteLine("Owner password reset successfully.");
    return;
}

await app.RunAsync();

public partial class Program;
