using FluentValidation;
using KnowledgeBase.Application.Topics;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace KnowledgeBase.Api.Controllers;

[Authorize]
[Route("api/tags")]
public sealed class TagsController(ITaxonomyService taxonomy) : ApiControllerBase
{
    [HttpGet]
    public Task<IReadOnlyList<TagDto>> List(CancellationToken cancellationToken) => taxonomy.ListTagsAsync(UserId, cancellationToken);

    [HttpPost]
    public async Task<ActionResult<TagDto>> Create(SaveTagRequest request, IValidator<SaveTagRequest> validator, CancellationToken cancellationToken)
    {
        if (await ValidateAsync(validator, request, cancellationToken) is { } invalid) return invalid;
        var tag = await taxonomy.CreateTagAsync(UserId, request, cancellationToken);
        return Created($"/api/tags/{tag.Id}", tag);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<TagDto>> Update(Guid id, SaveTagRequest request, IValidator<SaveTagRequest> validator, CancellationToken cancellationToken)
    {
        if (await ValidateAsync(validator, request, cancellationToken) is { } invalid) return invalid;
        return Ok(await taxonomy.UpdateTagAsync(UserId, id, request, cancellationToken));
    }
}
