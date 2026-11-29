import type { ExerciseType } from "@/learning/contracts/module";

export const DEFAULT_MINUTES_PER_QUESTION = 0.5;
export const EXTRA_SESSION_QUESTION_LIMIT = 10;

const exerciseTypes = [
  "typed-answer",
  "multiple-choice",
  "fill-gap",
  "word-ordering",
  "matching",
] as const satisfies readonly ExerciseType[];

function isExerciseType(value: string): value is ExerciseType {
  return exerciseTypes.some((exerciseType) => exerciseType === value);
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1]! + sorted[middle]!) / 2
    : sorted[middle]!;
}

export function estimateMinutesByExerciseType(
  attempts: readonly { exerciseType: string; durationMs?: number }[],
): Record<ExerciseType, number> {
  const durations = new Map<ExerciseType, number[]>();
  for (const exerciseType of exerciseTypes) durations.set(exerciseType, []);

  for (const attempt of attempts) {
    if (!isExerciseType(attempt.exerciseType)) continue;
    if (attempt.durationMs === undefined || !Number.isFinite(attempt.durationMs) || attempt.durationMs <= 0) continue;
    durations.get(attempt.exerciseType)!.push(attempt.durationMs / 60_000);
  }

  return {
    "typed-answer": estimateType(durations.get("typed-answer")!),
    "multiple-choice": estimateType(durations.get("multiple-choice")!),
    "fill-gap": estimateType(durations.get("fill-gap")!),
    "word-ordering": estimateType(durations.get("word-ordering")!),
    matching: estimateType(durations.get("matching")!),
  };
}

function estimateType(durations: readonly number[]): number {
  return durations.length === 0 ? DEFAULT_MINUTES_PER_QUESTION : median(durations);
}

export function typicalMinutesFromHistory(
  estimates: Record<ExerciseType, number>,
  attempts: readonly { exerciseType: string; durationMs?: number }[],
): number {
  const observedTypes = exerciseTypes.filter((exerciseType) => attempts.some((attempt) =>
    attempt.exerciseType === exerciseType
    && attempt.durationMs !== undefined
    && Number.isFinite(attempt.durationMs)
    && attempt.durationMs > 0,
  ));
  const values = observedTypes.length === 0
    ? Object.values(estimates)
    : observedTypes.map((exerciseType) => estimates[exerciseType]);
  return median(values);
}

export function estimatedQuestionCount(minutes: number, minutesPerQuestion: number): number {
  return Math.max(1, Math.round(minutes / minutesPerQuestion));
}
