import { addDays, mondayOf } from './dates.ts';
import { isOver, isTest } from './progress.ts';
import type { Day, Goal, LearnDay } from './types.ts';

/** Without a test or project that is still open, the week takes the place of the path. */
export const weekLeads = (goals: readonly Goal[], today: Day): boolean =>
  !goals.some((g) => (isTest(g) || g.type === 'project') && !isOver(g, today));

/**
 * The seven days of this week with what was learnt and what is due, and the first test after them.
 * Days that are past show nothing due, so that nothing ever looks missed.
 */
export function weekOf(goals: readonly Goal[], learnDays: readonly LearnDay[], today: Day) {
  const monday = mondayOf(today),
    learnt = new Set(learnDays.map((l) => l.day)),
    ahead = goals
      .filter((g) => g.date !== null && g.date >= today && !isOver(g, today))
      .sort((a, b) => a.date!.localeCompare(b.date!));
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(monday, i);
    return { day, learnt: learnt.has(day), due: ahead.filter((g) => g.date === day) };
  });
  const next = ahead.find((g) => isTest(g) && g.date! > addDays(monday, 6)) ?? null;
  return { days, next };
}
