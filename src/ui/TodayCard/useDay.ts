import { useApp } from '../../app/context.ts';
import { complete } from '../../domain/progress.ts';
import { loadOf, resolvePlan } from '../../domain/today.ts';
import { dailyRoutines, tasksOf } from './Routines.tsx';

export type Mood = 'plan' | 'done' | 'off' | 'routine' | 'empty';
/** Without tasks for today, the daily routines are what there is to do. */
function moodOf(tasks: readonly boolean[], routines: readonly boolean[], free: boolean): Mood {
  if (tasks.length) return tasks.every(Boolean) ? 'done' : 'plan';
  if (free) return 'off';
  if (routines.length) return routines.every(Boolean) ? 'done' : 'routine';
  return 'empty';
}

/** The tasks of today, and what they make of the day. */
export function useDay() {
  const { data, progress, ctx, calendar } = useApp(),
    today = ctx.today;
  const free = loadOf(data, today) === 0;
  const plan = data.plans.find((p) => p.day === today);
  const items = free ? [] : resolvePlan(data, plan?.items ?? [], today, progress);
  const routines = dailyRoutines(data, progress, calendar.ranges, today);
  const mood = moodOf(
    items.map((r) => r.done),
    routines.map((r) => complete(r.count)),
    free,
  );
  const habits = routines.flatMap((r) => tasksOf(r.goal));
  /** What the big card goes through, one after the other. */
  const rows = mood === 'routine' ? resolvePlan(data, habits, today, progress) : items;
  return { free, items, mood, rows };
}
