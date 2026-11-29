import type { ExerciseStrategy } from "@/learning/core/preferences";
import type { ExerciseType } from "@/learning/contracts/module";

export const MAX_NEW_SKILLS_PER_SESSION = 10;

export interface SessionCandidate {
  skillId: string;
  moduleId: string;
  itemId: string;
  focusId: string;
  estimatedMinutes: number;
  exerciseType?: ExerciseType;
  seed?: string;
}

export interface SessionPlanInput {
  dueReviews: SessionCandidate[];
  newItems: SessionCandidate[];
  practiceItems?: SessionCandidate[];
  strategy: ExerciseStrategy;
  timeBudgetMinutes?: number;
  maxNewSkills?: number;
  maxExercises?: number;
}

function alternate(due: SessionCandidate[], fresh: SessionCandidate[]): SessionCandidate[] {
  const result: SessionCandidate[] = [];
  const count = Math.max(due.length, fresh.length);
  for (let index = 0; index < count; index += 1) {
    if (due[index]) result.push(due[index]);
    if (fresh[index]) result.push(fresh[index]);
  }
  return result;
}

export function planSession(input: SessionPlanInput): SessionCandidate[] {
  if (
    (input.timeBudgetMinutes !== undefined
      && (!Number.isFinite(input.timeBudgetMinutes) || input.timeBudgetMinutes <= 0))
    || input.maxNewSkills !== undefined && input.maxNewSkills < 0
    || input.maxExercises !== undefined && input.maxExercises < 0
  ) return [];

  const seen = new Set<string>();
  const due = input.dueReviews.filter((item) => !seen.has(item.skillId) && Boolean(seen.add(item.skillId)));
  const fresh = input.newItems
    .filter((item) => !seen.has(item.skillId) && Boolean(seen.add(item.skillId)))
    .slice(0, input.maxNewSkills ?? MAX_NEW_SKILLS_PER_SESSION);
  const practice = (input.practiceItems ?? []).filter((item) => !seen.has(item.skillId) && Boolean(seen.add(item.skillId)));
  const ordered = input.strategy === "review-first"
    ? [...due, ...fresh, ...practice]
    : input.strategy === "new-first"
      ? [...fresh, ...due, ...practice]
      : [...alternate(due, fresh), ...practice];

  const plan: SessionCandidate[] = [];
  let spent = 0;
  for (const item of ordered) {
    if (!Number.isFinite(item.estimatedMinutes) || item.estimatedMinutes <= 0) continue;
    if (input.timeBudgetMinutes !== undefined && spent + item.estimatedMinutes > input.timeBudgetMinutes) continue;
    if (input.maxExercises !== undefined && plan.length >= input.maxExercises) break;
    plan.push(item);
    spent += item.estimatedMinutes;
  }
  return plan;
}
