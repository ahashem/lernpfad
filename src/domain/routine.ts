import { addDays, mondayOf, toDay } from './dates.ts';
import { activeTasks, complete, countGoal, flatSteps, taskKey, type Progress } from './progress.ts';
import { isOwnEntry } from './today.ts';
import type { Ctx, Day, Goal, LearnDay, Tick } from './types.ts';

/**
 * Whether no task was left open on a past day. Nothing records when a task was added, so up to the
 * last edit of the goal, a task that was not ticked before that day is taken as added later.
 */
function nothingLeft(g: Goal, p: Progress, day: Day): boolean {
  const mayBeNew = g.updatedAt > g.createdAt && day <= toDay(new Date(g.updatedAt));
  return flatSteps(g).every(({ step }) =>
    activeTasks(step).every((t) => {
      const days = p.tickDays.get(taskKey(g.id, step.id, t.id)) ?? new Set<Day>();
      return days.has(day) || (mayBeNew && ![...days].some((d) => d < day));
    }),
  );
}

/** Days in a row with everything ticked. Free days are skipped; today may still be open. */
export function routineRun(g: Goal, p: Progress, ticks: readonly Tick[], ctx: Ctx): number {
  const days = new Set(ticks.filter((t) => t.goalId === g.id).map((t) => t.day)),
    first = [...days].sort()[0];
  if (first === undefined) return 0;
  let run = complete(countGoal(p, g, ctx.today)) ? 1 : 0;
  for (let day = addDays(ctx.today, -1); day >= first; day = addDays(day, -1)) {
    if (days.has(day) && nothingLeft(g, p, day)) run++;
    else if (!ctx.isFree(day)) break;
  }
  return run;
}

export const daysThisWeek = (learnDays: readonly LearnDay[], today: Day): number => {
  const from = mondayOf(today),
    to = addDays(from, 6);
  return new Set(learnDays.filter((l) => l.day >= from && l.day <= to).map((l) => l.day)).size;
};

/**
 * The days a routine gets, and why a day is closed to it. One for every day also runs on free days.
 * On chosen days, a single task takes a place in the week plan and several take none.
 */
export function routineDays(
  picked: readonly number[],
  tasks: number,
  blocked: readonly ('free' | 'full' | null)[],
) {
  const closed = blocked.map((why) =>
    picked.length === 7 || (why === 'full' && tasks > 1) ? null : why,
  );
  return { days: picked.filter((day) => !closed[day]), closed };
}

/**
 * A running routine of this name, so a pack is not taken over twice. What a family made for itself
 * under a subject or in the week plan does not count, even if it has the same name.
 */
export const hasRoutine = (goals: readonly Goal[], title: string): boolean =>
  goals.some(
    (g) =>
      g.type === 'routine' &&
      g.title === title &&
      !g.subjectId &&
      !isOwnEntry(g) &&
      !g.doneAt &&
      !g.shelvedIn,
  );
