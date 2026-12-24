import { shareOn } from '../config/flags.ts';
import { addDays, mondayOf } from './dates.ts';
import { activeGoals, activeTasks, flatSteps, isOver, isTest, taskKey } from './progress.ts';
import type { Progress } from './progress.ts';
import { isPlanEntry, routinesOn } from './today.ts';
import { isGoalLocked } from './unlock.ts';
import type { Day, DayRange, Goal, ID, LearnDay, ProfileData } from './types.ts';

/** Without a test or project that is still open, the week takes the place of the path. */
export const weekLeads = (goals: readonly Goal[], today: Day): boolean =>
  !goals.some(
    (g) =>
      (isTest(g) || g.type === 'project') &&
      !isOver(g, today) &&
      // Tests rest only since packs can be shared. Until that is on, a locked one keeps its path.
      !(shareOn() && isGoalLocked(g, today)),
  );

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

/** The test that was written last, while nothing is planned and its offer was not turned down. */
export function offerAfter(goals: readonly Goal[], today: Day): Goal | null {
  if (goals.some((g) => isPlanEntry(g) && !isOver(g, today))) return null;
  const [last] = goals
    .filter((g) => isTest(g) && !g.shelvedIn && g.date !== null && g.date < today)
    .sort((a, b) => b.date!.localeCompare(a.date!));
  return last && !last.offerDismissed ? last : null;
}

/** One small thing of the week's plan: a task of a daily routine. */
export interface Entry {
  key: string;
  text: string;
  done: boolean;
  goalId: ID;
  routine: string;
}

/** A routine on a day with too many entries to list them all. */
export interface Fold {
  key: ID;
  title: string;
  entries: Entry[];
}

const MOST_LISTED = 3;

/** One day as it is shown. If its entries are too many together, each routine takes the place of its own. */
export function foldDay(day: readonly Entry[]): (Entry | Fold)[] {
  const routines = new Map<ID, Entry[]>();
  for (const e of day) routines.set(e.goalId, [...(routines.get(e.goalId) ?? []), e]);
  return [...routines].flatMap<Entry | Fold>(([key, entries]) =>
    day.length > MOST_LISTED && entries.length > 1
      ? [{ key, title: entries[0]!.routine, entries }]
      : entries,
  );
}

/** The entries of each of the seven days. A past day holds only what was done. */
export function weekEntries(
  d: Pick<ProfileData, 'goals' | 'subjects' | 'profile' | 'freeDays'>,
  progress: Progress,
  holidays: readonly DayRange[],
  today: Day,
): Entry[][] {
  const daily = activeGoals(d).filter((g) => g.repeat === 'daily');
  return Array.from({ length: 7 }, (_, i) => {
    const day = addDays(mondayOf(today), i),
      past = day < today;
    return (past ? daily : routinesOn(d, holidays, day))
      .flatMap((g) =>
        flatSteps(g).flatMap(({ step }) =>
          activeTasks(step).map((task) => {
            const key = taskKey(g.id, step.id, task.id);
            return {
              key,
              text: task.book ? `${task.book}: ${task.text}` : task.text,
              done: !!progress.tickDays.get(key)?.has(day),
              goalId: g.id,
              routine: g.title,
            };
          }),
        ),
      )
      .filter((entry) => !past || entry.done);
  });
}
