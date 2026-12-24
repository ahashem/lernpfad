import { useEffect } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt } from '../../app/feedback.ts';
import { ensurePlan } from '../../db/actions.ts';
import { complete } from '../../domain/progress.ts';
import { loadOf, resolvePlan, tasksOf, waitingHomework } from '../../domain/today.ts';
import type { Goal } from '../../domain/types.ts';
import { dailyRoutines } from './Routines.tsx';

export type Mood = 'plan' | 'done' | 'off' | 'routine' | 'waiting' | 'empty';
/** Without tasks for today, the daily routines are what there is to do. */
function moodOf(
  tasks: readonly boolean[],
  routines: readonly boolean[],
  free: boolean,
  waiting: Goal | undefined,
): Mood {
  if (tasks.length) return tasks.every(Boolean) ? 'done' : 'plan';
  if (free) return 'off';
  if (routines.length) return routines.every(Boolean) ? 'done' : 'routine';
  return waiting ? 'waiting' : 'empty';
}

/** The tasks of today, planned if they are not yet, and what they make of the day. */
export function useDay() {
  const { data, progress, ctx, calendar } = useApp(),
    today = ctx.today;
  const free = loadOf(data, today) === 0;
  const plan = data.plans.find((p) => p.day === today);
  const items = free ? [] : resolvePlan(data, plan?.items ?? [], today, progress);
  useEffect(() => {
    if (!free && items.length === 0) void attempt(ensurePlan(data.profile.id, today));
  }, [free, items.length, data.goals, today, data.profile.id]);
  const routines = dailyRoutines(data, progress, calendar.ranges, today);
  const waiting = waitingHomework(data, today);
  const mood = moodOf(
    items.map((r) => r.done),
    routines.map((r) => complete(r.count)),
    free,
    waiting,
  );
  const habits = routines.flatMap((r) => tasksOf(r.goal));
  /** What the big card goes through, one after the other. */
  const rows = mood === 'routine' ? resolvePlan(data, habits, today, progress) : items;
  return { free, items, mood, rows, waiting: mood === 'waiting' ? waiting : undefined };
}
