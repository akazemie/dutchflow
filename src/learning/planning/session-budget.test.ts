import { describe, expect, it } from "vitest";
import {
  DEFAULT_MINUTES_PER_QUESTION,
  estimateMinutesByExerciseType,
  estimatedQuestionCount,
  typicalMinutesFromHistory,
} from "./session-budget";

describe("estimateMinutesByExerciseType", () => {
  it("uses each exercise type's median duration and falls back for types without history", () => {
    const attempts = [
      { exerciseType: "typed-answer", durationMs: 60_000 },
      { exerciseType: "typed-answer", durationMs: 120_000 },
      { exerciseType: "multiple-choice", durationMs: 20_000 },
      { exerciseType: "multiple-choice", durationMs: 40_000 },
    ];

    expect(estimateMinutesByExerciseType(attempts)).toMatchObject({
      "typed-answer": 1.5,
      "multiple-choice": 0.5,
      "fill-gap": DEFAULT_MINUTES_PER_QUESTION,
      "word-ordering": DEFAULT_MINUTES_PER_QUESTION,
      matching: DEFAULT_MINUTES_PER_QUESTION,
    });
  });

  it("ignores missing, zero, invalid, and unknown exercise durations", () => {
    const estimates = estimateMinutesByExerciseType([
      { exerciseType: "typed-answer" },
      { exerciseType: "typed-answer", durationMs: 0 },
      { exerciseType: "future-type", durationMs: 600_000 },
    ]);

    expect(estimates["typed-answer"]).toBe(DEFAULT_MINUTES_PER_QUESTION);
    expect(estimates.matching).toBe(DEFAULT_MINUTES_PER_QUESTION);
  });

  it("estimates settings from observed type medians and rounds the question count", () => {
    const history = [
      { exerciseType: "typed-answer", durationMs: 60_000 },
      { exerciseType: "typed-answer", durationMs: 120_000 },
      { exerciseType: "multiple-choice", durationMs: 30_000 },
    ];
    const estimates = estimateMinutesByExerciseType(history);
    const minutesPerQuestion = typicalMinutesFromHistory(estimates, history);

    expect(minutesPerQuestion).toBe(1);
    expect(estimatedQuestionCount(10, minutesPerQuestion)).toBe(10);
  });

  it("uses the thirty-second fallback until a usable duration is recorded", () => {
    const attempts = [{ exerciseType: "typed-answer", durationMs: undefined }];
    const estimates = estimateMinutesByExerciseType(attempts);

    expect(typicalMinutesFromHistory(estimates, attempts)).toBe(DEFAULT_MINUTES_PER_QUESTION);
    expect(estimatedQuestionCount(5, DEFAULT_MINUTES_PER_QUESTION)).toBe(10);
  });
});
