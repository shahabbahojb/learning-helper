namespace KnowledgeBase.Domain.Reviews;

public enum ReviewResult { Forgot, Difficult, PartlyRemembered, Understood, Easy, Skipped }

public sealed record ReviewSchedule(int Rung, DateOnly NextReviewDate);

public static class ReviewScheduler
{
    public static readonly int[] IntervalDays = [1, 3, 7, 14, 30, 60, 120, 240];

    public static ReviewSchedule Schedule(int currentRung, ReviewResult result, DateOnly reviewDate)
    {
        var rung = Math.Clamp(currentRung, 0, IntervalDays.Length - 1);
        rung = result switch
        {
            ReviewResult.Forgot => 0,
            ReviewResult.Difficult => Math.Max(0, rung - 1),
            ReviewResult.PartlyRemembered => rung,
            ReviewResult.Understood => Math.Min(IntervalDays.Length - 1, rung + 1),
            ReviewResult.Easy => Math.Min(IntervalDays.Length - 1, rung + 2),
            ReviewResult.Skipped => rung,
            _ => throw new ArgumentOutOfRangeException(nameof(result))
        };

        var days = result == ReviewResult.Skipped ? 1 : IntervalDays[rung];
        return new ReviewSchedule(rung, reviewDate.AddDays(days));
    }
}
