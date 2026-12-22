import { toDay } from './dates.ts';
import { activeSections, activeSteps, buildProgress, levelOf } from './progress.ts';
import type { Goal, Outcome, Rating, Result, Section } from './types.ts';

/** How safe the child felt, up to the day of the test. A later rating already knows how it went. */
export function sectionAverage(ratings: readonly Rating[], g: Goal, s: Section): number | null {
  const p = buildProgress({
    ticks: [],
    ratings: ratings.filter((r) => g.date === null || toDay(new Date(r.at)) <= g.date),
  });
  const levels = activeSteps(s)
    .map((x) => levelOf(p, g.id, x.id))
    .filter((l) => l !== null);
  return levels.length ? levels.reduce<number>((a, b) => a + b, 0) / levels.length : null;
}
export const expectedOutcome = (avg: number): Outcome => (avg >= 3 ? 1 : avg >= 2 ? 2 : 3);

export function latestResults(results: readonly Result[], goalId: string): Map<string, Outcome> {
  const out = new Map<string, Outcome>();
  for (const r of results.filter((x) => x.goalId === goalId).sort((a, b) => a.at - b.at))
    out.set(r.sectionId, r.outcome);
  return out;
}

/** The self-assessment was good: at least 2 sections compare and at least 75% match. */
export function wellCalibrated(
  ratings: readonly Rating[],
  g: Goal,
  results: readonly Result[],
): boolean {
  const outcomes = latestResults(results, g.id);
  let compared = 0,
    matched = 0;
  for (const s of activeSections(g)) {
    const outcome = outcomes.get(s.id),
      avg = sectionAverage(ratings, g, s);
    if (outcome === undefined || avg === null) continue;
    compared++;
    if (expectedOutcome(avg) === outcome) matched++;
  }
  return compared >= 2 && matched / compared >= 0.75;
}
