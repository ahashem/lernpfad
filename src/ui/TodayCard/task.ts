import { useApp } from '../../app/context.ts';
import { firstTap } from '../../app/hooks.ts';
import { setTick } from '../../db/actions.ts';
import { diffDays } from '../../domain/dates.ts';
import { taskKey } from '../../domain/progress.ts';
import type { ResolvedItem } from '../../domain/today.ts';
import type { PlanItem } from '../../domain/types.ts';
import { xpOfNextTick } from '../../domain/xp.ts';
import { t } from '../../i18n/index.ts';

/** What one task of the day says about itself, and how it is ticked. */
export function useTask(
  { item, goal, task, done }: ResolvedItem,
  onTicked: (item: PlanItem) => void,
) {
  const { data, ctx, subject, run } = useApp();
  const key = taskKey(item.goalId, item.stepId, item.taskId),
    sub = subject(goal.subjectId),
    when = goal.date && goal.date >= ctx.today ? t.time.left(diffDays(ctx.today, goal.date)) : '';
  return {
    sub,
    text: task.book ? `${task.book}: ${task.text}` : task.text,
    // Homework and plan entries are named after their one task, so only the subject says more.
    context: goal.title === task.text ? [sub?.name] : [sub?.name, goal.title],
    when,
    tick: () => {
      if (!firstTap(key)) return;
      if (!done) onTicked(item);
      const xp = done ? 0 : xpOfNextTick(data, goal.id, ctx.today);
      void run(setTick(data.profile.id, ctx, item, !done), xp ? t.step.plusXp(xp) : undefined);
    },
  };
}
