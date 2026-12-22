import { useApp } from '../../app/context.ts';
import { activeGoals, complete, countGoal, isOver } from '../../domain/progress.ts';
import type { ID } from '../../domain/types.ts';
import { isGoalLocked } from '../../domain/unlock.ts';
import { t } from '../../i18n/index.ts';
import { SubjectIcon, subjectVar } from '../Icon/SubjectIcon.tsx';
import shared from '../shared.module.css';
import s from './TodayCard.module.css';

/** Daily routines as small chips, beside the tasks of the day. */
export function Routines({ onShow }: { onShow: (goalId: ID) => void }) {
  const {
    data,
    progress,
    ctx: { today },
    subject,
  } = useApp();
  const routines = activeGoals(data).filter(
    (g) => g.repeat === 'daily' && !isOver(g, today) && !isGoalLocked(g, today),
  );
  if (!routines.length) return null;
  return (
    <div className={s.routines}>
      <span>{t.today.routines}</span>
      {routines.map((g) => {
        const c = countGoal(progress, g, today),
          sub = subject(g.subjectId);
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
