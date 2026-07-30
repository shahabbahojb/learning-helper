using FluentValidation;
using KnowledgeBase.Application.Common;
using KnowledgeBase.Application.Topics;
using KnowledgeBase.Domain.Topics;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace KnowledgeBase.Api.Controllers;

[Authorize]
[Route("api/topics")]
public sealed class TopicsController(ITopicService topics) : ApiControllerBase
{
    [HttpGet]
    public Task<PagedResult<TopicListItem>> List([FromQuery] int page = 1, [FromQuery] int pageSize = 30,
        [FromQuery] string? search = null, [FromQuery] TopicStatus? status = null, CancellationToken cancellationToken = default) =>
        topics.ListAsync(UserId, new TopicQuery(page, pageSize, search, status), cancellationToken);

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<TopicDetails>> Get(Guid id, CancellationToken cancellationToken)
    {
        var topic = await topics.GetAsync(UserId, id, cancellationToken);
        SetVersion(topic.Version);
        return Ok(topic);
    }

    [HttpGet("archived")]
    public Task<PagedResult<TopicListItem>> ListArchived([FromQuery] int page = 1, [FromQuery] int pageSize = 30,
        CancellationToken cancellationToken = default) =>
        topics.ListArchivedAsync(UserId, page, pageSize, cancellationToken);

    [HttpPost]
    public async Task<ActionResult<TopicDetails>> Create(CreateTopicRequest request, IValidator<CreateTopicRequest> validator, CancellationToken cancellationToken)
    {
        if (await ValidateAsync(validator, request, cancellationToken) is { } invalid) return invalid;
        var topic = await topics.CreateAsync(UserId, request, cancellationToken);
        SetVersion(topic.Version);
        return CreatedAtAction(nameof(Get), new { id = topic.Id }, topic);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<TopicDetails>> Save(Guid id, SaveTopicRequest request, IValidator<SaveTopicRequest> validator, CancellationToken cancellationToken)
    {
        if (!TryGetExpectedVersion(out var version))
            return Problem(statusCode: StatusCodes.Status428PreconditionRequired, title: "If-Match is required.");
        if (await ValidateAsync(validator, request, cancellationToken) is { } invalid) return invalid;
        var topic = await topics.SaveAsync(UserId, id, version, request, cancellationToken);
        SetVersion(topic.Version);
        return Ok(topic);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Archive(Guid id, CancellationToken cancellationToken)
    {
        if (!TryGetExpectedVersion(out var version))
            return Problem(statusCode: StatusCodes.Status428PreconditionRequired, title: "If-Match is required.");
        await topics.ArchiveAsync(UserId, id, version, cancellationToken);
        return NoContent();
    }

    [HttpPost("{id:guid}/restore")]
    public async Task<ActionResult<TopicDetails>> Restore(Guid id, CancellationToken cancellationToken)
    {
        if (!TryGetExpectedVersion(out var version))
            return Problem(statusCode: StatusCodes.Status428PreconditionRequired, title: "If-Match is required.");
        var topic = await topics.RestoreAsync(UserId, id, version, cancellationToken);
        SetVersion(topic.Version);
        return Ok(topic);
    }
}
