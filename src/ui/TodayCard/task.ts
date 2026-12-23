import { useApp } from '../../app/context.ts';
import { firstTap } from '../../app/hooks.ts';
import { setTick } from '../../db/actions.ts';
import { diffDays } from '../../domain/dates.ts';
import { taskKey } from '../../domain/progress.ts';
import type { ResolvedItem } from '../../domain/today.ts';
import type { PlanItem } from '../../domain/types.ts';
import { XP_PER_TICK } from '../../domain/xp.ts';
import { t } from '../../i18n/index.ts';

/** What one task of the day says about itself, and how it is ticked. */
export function useTask(
  { item, goal, task, done }: ResolvedItem,
  onTicked: (item: PlanItem) => void,
) {
  const { data, ctx, subject, run } = useApp();
  const key = taskKey(item.goalId, item.stepId, item.taskId),
    when = goal.date && goal.date >= ctx.today ? t.time.left(diffDays(ctx.today, goal.date)) : '';
  return {
    sub: subject(goal.subjectId),
    text: task.book ? `${task.book}: ${task.text}` : task.text,
    // A plan entry is named after its one task, so its second line is the subject.
    context: [goal.title === task.text ? subject(goal.subjectId)?.name : goal.title, when]
      .filter(Boolean)
      .join(', '),
    tick: () => {
      if (!firstTap(key)) return;
      if (!done) onTicked(item);
      void run(
        setTick(data.profile.id, ctx, item, !done),
        done ? undefined : t.step.plusXp(XP_PER_TICK),
      );
    },
  };
}
