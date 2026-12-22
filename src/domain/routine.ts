import { addDays, mondayOf } from './dates.ts';
import { complete, countGoal, type Progress } from './progress.ts';
import type { Ctx, Day, Goal, LearnDay, Tick } from './types.ts';

const allDone = (g: Goal, p: Progress, day: Day) => complete(countGoal(p, g, day));

/** Days in a row with everything ticked. Free days are skipped; today may still be open. */
export function routineRun(g: Goal, p: Progress, ticks: readonly Tick[], ctx: Ctx): number {
  const first = ticks.reduce<Day | null>(
    (a, t) => (t.goalId === g.id && (a === null || t.day < a) ? t.day : a),
    null,
  );
  if (first === null) return 0;
  let run = allDone(g, p, ctx.today) ? 1 : 0;
  for (let day = addDays(ctx.today, -1); day >= first; day = addDays(day, -1)) {
    if (allDone(g, p, day)) run++;
    else if (!ctx.isFree(day)) break;
  }
  return run;
}

export const daysThisWeek = (learnDays: readonly LearnDay[], today: Day): number => {
  const from = mondayOf(today),
    to = addDays(from, 6);
  return new Set(learnDays.filter((l) => l.day >= from && l.day <= to).map((l) => l.day)).size;
};
