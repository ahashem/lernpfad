import { useApp } from '../../app/context.ts';
import { complete, countGoal, type Count, type Progress } from '../../domain/progress.ts';
import { routinesOn } from '../../domain/today.ts';
import type { Day, DayRange, Goal, ID, ProfileData } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { SubjectIcon, subjectVar } from '../Icon/SubjectIcon.tsx';
import shared from '../shared.module.css';
import s from './TodayCard.module.css';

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

/** The routines of today as small chips, beside the tasks of the day. */
export function Routines({ onShow }: { onShow: (goalId: ID) => void }) {
  const {
    data,
    progress,
    ctx: { today },
    calendar,
    subject,
  } = useApp();
  const routines = dailyRoutines(data, progress, calendar.ranges, today);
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
