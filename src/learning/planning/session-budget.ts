export const QUESTIONS_PER_MINUTE = 2;
export const EXTRA_SESSION_MINUTES = 5;
export const ESTIMATED_MINUTES_PER_QUESTION = 1 / QUESTIONS_PER_MINUTE;

export function questionsForMinutes(minutes: number): number {
  return minutes * QUESTIONS_PER_MINUTE;
}
