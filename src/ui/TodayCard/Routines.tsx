import { useApp } from '../../app/context.ts';
import {
  activeGoals,
  complete,
  countGoal,
  isOver,
  type Count,
  type Progress,
} from '../../domain/progress.ts';
import type { Day, Goal, ID, ProfileData } from '../../domain/types.ts';
import { isGoalLocked } from '../../domain/unlock.ts';
import { t } from '../../i18n/index.ts';
import { SubjectIcon, subjectVar } from '../Icon/SubjectIcon.tsx';
import shared from '../shared.module.css';
import s from './TodayCard.module.css';

export const dailyRoutines = (
  data: Pick<ProfileData, 'goals' | 'subjects'>,
  progress: Progress,
  today: Day,
): { goal: Goal; count: Count }[] =>
  activeGoals(data)
    .filter((g) => g.repeat === 'daily' && !isOver(g, today) && !isGoalLocked(g, today))
    .map((goal) => ({ goal, count: countGoal(progress, goal, today) }));

/** Daily routines as small chips, beside the tasks of the day. */
export function Routines({ onShow }: { onShow: (goalId: ID) => void }) {
  const {
    data,
    progress,
    ctx: { today },
    subject,
  } = useApp();
  const routines = dailyRoutines(data, progress, today);
  if (!routines.length) return null;
  return (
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
            {sub?.name}{' '}
            <b>
              {c.done}/{c.total}
            </b>
          </button>
        );
      })}
    </div>
  );
}
