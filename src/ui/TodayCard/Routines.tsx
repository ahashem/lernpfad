import { useApp } from '../../app/context.ts';
import {
  activeTasks,
  complete,
  countGoal,
  flatSteps,
  type Count,
  type Progress,
} from '../../domain/progress.ts';
import {
  isPlanEntry,
  resolvePlan,
  routinesOn,
  sameItem,
  type ResolvedItem,
} from '../../domain/today.ts';
import type { Day, DayRange, Goal, ID, PlanItem, ProfileData } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { SubjectIcon, subjectVar } from '../Icon/SubjectIcon.tsx';
import shared from '../shared.module.css';
import s from './TodayCard.module.css';
import { TodayItem } from './TodayItem.tsx';

export const dailyRoutines = (
  data: ProfileData,
  progress: Progress,
  holidays: readonly DayRange[],
  today: Day,
): { goal: Goal; count: Count }[] =>
  routinesOn(data, holidays, today).map((goal) => ({
    goal,
    count: countGoal(progress, goal, today),
  }));

export const tasksOf = (goal: Goal): PlanItem[] =>
  flatSteps(goal).flatMap(({ step }) =>
    activeTasks(step).map((task) => ({ goalId: goal.id, stepId: step.id, taskId: task.id })),
  );

/** The routines of today as small chips, beside the tasks of the day. */
export function Routines({
  now,
  onShow,
}: {
  /** The task on the big card, which is not listed again. */
  now: ResolvedItem | undefined;
  onShow: (goalId: ID) => void;
}) {
  const {
    data,
    progress,
    ctx: { today },
    calendar,
    subject,
  } = useApp();
  const all = dailyRoutines(data, progress, calendar.ranges, today);
  const planned = all
    .flatMap(({ goal }) => (isPlanEntry(goal) ? tasksOf(goal) : []))
    .filter((item) => !now || !sameItem(item, now.item));
  const routines = all.filter(({ goal }) => !isPlanEntry(goal));
  const chips = routines.length > 0 && (
    <div className={s.routines}>
      <span>{t.today.routines}</span>
      {routines.map(({ goal: g, count: c }) => {
        const sub = subject(g.subjectId);
        return (
          <button
            key={g.id}
            type="button"
            className={shared.chip}
            data-full={complete(c) || undefined}
            style={subjectVar(sub?.color)}
            onClick={() => onShow(g.id)}
          >
            <SubjectIcon icon={sub?.icon ?? ''} />
            {sub?.name ?? g.title}{' '}
            <b>
              {c.done}/{c.total}
            </b>
          </button>
        );
      })}
    </div>
  );
  return (
    <>
      {planned.length > 0 && (
        <>
          <h3 className={shared.help}>{t.plan.fromPlan}</h3>
          <ol className={s.list}>
            {resolvePlan(data, planned, today, progress).map((entry) => (
              <TodayItem
                key={entry.item.taskId}
                entry={entry}
                onShow={() => onShow(entry.goal.id)}
                // No face follows a routine, so the card has nothing to remember.
                onTicked={() => {}}
              />
            ))}
          </ol>
        </>
      )}
      {chips}
    </>
  );
}
