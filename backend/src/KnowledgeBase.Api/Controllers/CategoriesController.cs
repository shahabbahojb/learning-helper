using FluentValidation;
using KnowledgeBase.Application.Topics;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace KnowledgeBase.Api.Controllers;

[Authorize]
[Route("api/categories")]
public sealed class CategoriesController(ITaxonomyService taxonomy) : ApiControllerBase
{
    [HttpGet]
    public Task<IReadOnlyList<CategoryDto>> List(CancellationToken cancellationToken) => taxonomy.ListCategoriesAsync(UserId, cancellationToken);

    [HttpPost]
    public async Task<ActionResult<CategoryDto>> Create(SaveCategoryRequest request, IValidator<SaveCategoryRequest> validator, CancellationToken cancellationToken)
    {
        if (await ValidateAsync(validator, request, cancellationToken) is { } invalid) return invalid;
        var category = await taxonomy.CreateCategoryAsync(UserId, request, cancellationToken);
        return Created($"/api/categories/{category.Id}", category);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<CategoryDto>> Update(Guid id, SaveCategoryRequest request, IValidator<SaveCategoryRequest> validator, CancellationToken cancellationToken)
    {
        if (await ValidateAsync(validator, request, cancellationToken) is { } invalid) return invalid;
        return Ok(await taxonomy.UpdateCategoryAsync(UserId, id, request, cancellationToken));
    }
}
