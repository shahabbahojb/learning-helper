using System.Security.Claims;
using FluentValidation;
using Microsoft.AspNetCore.Mvc;

namespace KnowledgeBase.Api.Controllers;

[ApiController]
public abstract class ApiControllerBase : ControllerBase
{
    protected Guid UserId => Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id)
        ? id
        : throw new UnauthorizedAccessException("The authenticated owner identifier is missing.");

    protected async Task<ActionResult?> ValidateAsync<T>(IValidator<T> validator, T request, CancellationToken cancellationToken)
    {
        var result = await validator.ValidateAsync(request, cancellationToken);
        if (result.IsValid) return null;

        var errors = result.Errors
            .GroupBy(x => char.ToLowerInvariant(x.PropertyName[0]) + x.PropertyName[1..])
            .ToDictionary(group => group.Key, group => group.Select(x => x.ErrorMessage).Distinct().ToArray());
        return ValidationProblem(new ValidationProblemDetails(errors)
        {
            Title = "One or more validation errors occurred.",
            Status = StatusCodes.Status400BadRequest
        });
    }

    protected bool TryGetExpectedVersion(out long version)
    {
        var value = Request.Headers["If-Match"].FirstOrDefault()?.Trim().Trim('"');
        return long.TryParse(value, out version);
    }

    protected void SetVersion(long version) => Response.Headers.ETag = $"\"{version}\"";
}
