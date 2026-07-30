using System.Security.Cryptography;
using System.Text;
using KnowledgeBase.Infrastructure.Identity;
using KnowledgeBase.Infrastructure.Persistence;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace KnowledgeBase.Api.Controllers;

[Route("api/auth")]
public sealed class AuthController(
    KnowledgeBaseDbContext db,
    UserManager<ApplicationUser> userManager,
    SignInManager<ApplicationUser> signInManager,
    IAntiforgery antiforgery,
    IConfiguration configuration) : ApiControllerBase
{
    [HttpGet("setup-status")]
    [AllowAnonymous]
    public async Task<ActionResult<SetupStatusResponse>> SetupStatus(CancellationToken cancellationToken) =>
        Ok(new SetupStatusResponse(!await db.Users.AnyAsync(cancellationToken)));

    [HttpGet("csrf")]
    [AllowAnonymous]
    public ActionResult<CsrfResponse> Csrf()
    {
        var tokens = antiforgery.GetAndStoreTokens(HttpContext);
        return Ok(new CsrfResponse(tokens.RequestToken!));
    }

    [HttpPost("setup")]
    [AllowAnonymous]
    [EnableRateLimiting("authentication")]
    public async Task<ActionResult<OwnerResponse>> Setup(SetupRequest request, CancellationToken cancellationToken)
    {
        if (await db.Users.AnyAsync(cancellationToken)) return NotFound();
        if (!IsValidSetupToken(request.SetupToken)) return Unauthorized(new ProblemDetails { Title = "Invalid setup token." });
        if (string.IsNullOrWhiteSpace(request.DisplayName) || request.DisplayName.Trim().Length > 80)
            return ValidationProblem(new ValidationProblemDetails(new Dictionary<string, string[]> { ["displayName"] = ["Display name is required and must be 80 characters or fewer."] }));

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await db.Database.ExecuteSqlRawAsync("LOCK TABLE \"AspNetUsers\" IN EXCLUSIVE MODE", cancellationToken);
        if (await db.Users.AnyAsync(cancellationToken)) return NotFound();

        var user = new ApplicationUser
        {
            Id = Guid.CreateVersion7(),
            UserName = request.Email.Trim(),
            Email = request.Email.Trim(),
            DisplayName = request.DisplayName.Trim(),
            Locale = request.Locale is "fa" ? "fa" : "en",
            TimeZone = string.IsNullOrWhiteSpace(request.TimeZone) ? "Asia/Tehran" : request.TimeZone.Trim()
        };

        var result = await userManager.CreateAsync(user, request.Password);
        if (!result.Succeeded)
        {
            var errors = result.Errors.GroupBy(x => x.Code).ToDictionary(x => x.Key, x => x.Select(error => error.Description).ToArray());
            return ValidationProblem(new ValidationProblemDetails(errors));
        }

        await transaction.CommitAsync(cancellationToken);
        await signInManager.SignInAsync(user, isPersistent: true);
        return Created("/api/auth/me", OwnerResponse.From(user));
    }

    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("authentication")]
    public async Task<ActionResult<OwnerResponse>> Login(LoginRequest request)
    {
        var user = await userManager.FindByEmailAsync(request.Email.Trim());
        if (user is null) return Unauthorized(new ProblemDetails { Title = "Email or password is incorrect." });

        var result = await signInManager.PasswordSignInAsync(user, request.Password, request.RememberMe, lockoutOnFailure: true);
        if (!result.Succeeded)
            return Unauthorized(new ProblemDetails { Title = result.IsLockedOut ? "Account temporarily locked." : "Email or password is incorrect." });

        user.LastLoginAt = DateTimeOffset.UtcNow;
        await userManager.UpdateAsync(user);
        return Ok(OwnerResponse.From(user));
    }

    [HttpPost("logout")]
    [Authorize]
    public async Task<IActionResult> Logout()
    {
        await signInManager.SignOutAsync();
        return NoContent();
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<OwnerResponse>> Me()
    {
        var user = await userManager.GetUserAsync(User);
        return user is null ? Unauthorized() : Ok(OwnerResponse.From(user));
    }

    private bool IsValidSetupToken(string provided)
    {
        var expected = configuration["OwnerSetupToken"] ?? string.Empty;
        if (expected.Length < 16 || provided.Length != expected.Length) return false;
        return CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(provided), Encoding.UTF8.GetBytes(expected));
    }
}

public sealed record SetupRequest(string SetupToken, string DisplayName, string Email, string Password, string Locale, string TimeZone);
public sealed record LoginRequest(string Email, string Password, bool RememberMe);
public sealed record SetupStatusResponse(bool SetupRequired);
public sealed record CsrfResponse(string Token);
public sealed record OwnerResponse(Guid Id, string DisplayName, string Email, string Locale, string TimeZone)
{
    public static OwnerResponse From(ApplicationUser user) => new(user.Id, user.DisplayName, user.Email!, user.Locale, user.TimeZone);
}
