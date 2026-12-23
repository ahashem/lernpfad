import { useApp } from '../../app/context.ts';
import { activeGoals } from '../../domain/progress.ts';
import { daysThisWeek } from '../../domain/routine.ts';
import { weekEntries, weekOf } from '../../domain/week.ts';

/** This week as the strip, the path and the sheet show it. */
export function useWeek() {
  const { data, progress, calendar, ctx } = useApp();
  const { days, next } = weekOf(activeGoals(data), data.learnDays, ctx.today),
    entries = weekEntries(data, progress, calendar.ranges, ctx.today),
    planned = entries.some((e) => e.length > 0);
  return {
    learnt: daysThisWeek(data.learnDays, ctx.today),
    next,
    days: days.map((d, i) => ({
      ...d,
      entries: entries[i]!,
      // Only a plan has free days, and a past day is never called anything.
      free: planned && d.day >= ctx.today && !d.due.length,
    })),
  };
}
