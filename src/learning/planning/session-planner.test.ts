import { describe, expect, it } from "vitest";
import { planSession, type SessionCandidate } from "./session-planner";

const due: SessionCandidate[] = [
  { skillId: "due-1", moduleId: "verbs", itemId: "verb:lopen", focusId: "perfectum", estimatedMinutes: 2 },
  { skillId: "due-2", moduleId: "verbs", itemId: "verb:werken", focusId: "perfectum", estimatedMinutes: 2 },
];
const fresh: SessionCandidate[] = [
  { skillId: "new-1", moduleId: "verbs", itemId: "verb:lopen", focusId: "imperfectum-singular", estimatedMinutes: 2 },
  { skillId: "new-2", moduleId: "vocabulary", itemId: "word:fiets", focusId: "meaning", estimatedMinutes: 2 },
];
const practice: SessionCandidate[] = [
  { skillId: "known-1", moduleId: "verbs", itemId: "verb:lopen", focusId: "perfectum", estimatedMinutes: 2 },
];

describe("planSession", () => {
  it("alternates due reviews and new items within the learner's time budget", () => {
    expect(planSession({ dueReviews: due, newItems: fresh, strategy: "balanced", timeBudgetMinutes: 6 }).map(({ skillId }) => skillId))
      .toEqual(["due-1", "new-1", "due-2"]);
  });

  it("orders reviews first or new items first when requested", () => {
    const reviewFirst = planSession({ dueReviews: due, newItems: fresh, strategy: "review-first", timeBudgetMinutes: 4 });
    const newFirst = planSession({ dueReviews: due, newItems: fresh, strategy: "new-first", timeBudgetMinutes: 4 });

    expect(reviewFirst.map(({ skillId }) => skillId)).toEqual(["due-1", "due-2"]);
    expect(newFirst.map(({ skillId }) => skillId)).toEqual(["new-1", "new-2"]);
  });

  it.each(["balanced", "review-first", "new-first"] as const)(
    "caps new skills at ten independently of reviews with the %s strategy",
    (strategy) => {
      const manyDue = Array.from({ length: 15 }, (_, index) => ({
        ...due[0]!,
        skillId: `due-${index + 1}`,
      }));
      const manyNew = Array.from({ length: 15 }, (_, index) => ({
        ...fresh[0]!,
        skillId: `new-${index + 1}`,
      }));
      const plan = planSession({
        dueReviews: manyDue,
        newItems: manyNew,
        strategy,
        timeBudgetMinutes: 100,
      });

      expect(plan.filter(({ skillId }) => skillId.startsWith("due-"))).toHaveLength(15);
      expect(plan.filter(({ skillId }) => skillId.startsWith("new-"))).toHaveLength(10);
      expect(plan[0]?.skillId.startsWith(strategy === "new-first" ? "new-" : "due-")).toBe(true);
    },
  );

  it("adds already learned skills as fallback practice after due and new items", () => {
    const plan = planSession({
      dueReviews: [], newItems: [], practiceItems: practice, strategy: "balanced", timeBudgetMinutes: 2,
    });

    expect(plan).toEqual(practice);
  });

  it("avoids duplicates and returns an empty plan for a non-positive budget", () => {
    const duplicate = { skillId: "due-1", moduleId: "verbs", itemId: "verb:lopen", focusId: "perfectum", estimatedMinutes: 1 };
    expect(planSession({ dueReviews: [duplicate], newItems: [duplicate], strategy: "balanced", timeBudgetMinutes: 2 }))
      .toEqual([duplicate]);
    expect(planSession({ dueReviews: due, newItems: fresh, strategy: "balanced", timeBudgetMinutes: 0 })).toEqual([]);
  });
});
