using FluentAssertions;
using KnowledgeBase.Domain.Reviews;

namespace KnowledgeBase.UnitTests.Reviews;

public sealed class ReviewSchedulerTests
{
    private static readonly DateOnly Today = new(2026, 7, 29);

    [Theory]
    [InlineData(4, ReviewResult.Forgot, 0, 1)]
    [InlineData(4, ReviewResult.Difficult, 3, 14)]
    [InlineData(4, ReviewResult.PartlyRemembered, 4, 30)]
    [InlineData(4, ReviewResult.Understood, 5, 60)]
    [InlineData(4, ReviewResult.Easy, 6, 120)]
    [InlineData(4, ReviewResult.Skipped, 4, 1)]
    public void Schedule_UsesTheExplainableIntervalLadder(int currentRung, ReviewResult result, int expectedRung, int expectedDays)
    {
        var schedule = ReviewScheduler.Schedule(currentRung, result, Today);
        schedule.Rung.Should().Be(expectedRung);
        schedule.NextReviewDate.Should().Be(Today.AddDays(expectedDays));
    }

    [Fact]
    public void Schedule_ClampsInvalidStoredRungs()
    {
        ReviewScheduler.Schedule(99, ReviewResult.Easy, Today).Rung.Should().Be(7);
        ReviewScheduler.Schedule(-2, ReviewResult.Difficult, Today).Rung.Should().Be(0);
    }
}
