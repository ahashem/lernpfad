import { useApp } from '../../app/context.ts';
import { diffDays } from '../../domain/dates.ts';
import { activeGoals, countGoal, isOver, isTest } from '../../domain/progress.ts';
import type { ID } from '../../domain/types.ts';
import { isGoalLocked } from '../../domain/unlock.ts';
import { t } from '../../i18n/index.ts';
import { Bar } from '../Bar/Bar.tsx';
import { SubjectIcon, subjectVar } from '../Icon/SubjectIcon.tsx';
import s from './TodayCard.module.css';

/** The way to the next tests, and the very next one. */
export function NextTest({ onShow }: { onShow: (goalId: ID) => void }) {
  const {
    data,
    progress,
    ctx: { today },
    subject,
  } = useApp();
  const tests = activeGoals(data).filter(
    (g) => isTest(g) && g.date && !isOver(g, today) && !isGoalLocked(g, today),
  );
  const way = tests
    .map((g) => countGoal(progress, g, today))
    .reduce((a, c) => ({ done: a.done + c.done, total: a.total + c.total }), { done: 0, total: 0 });
  const next = tests[0];
  return (
    <>
      {way.total > 0 && (
        <div className={s.way}>
          <span aria-hidden="true">{t.today.way}</span>
          <Bar done={way.done} total={way.total} label={t.today.wayLabel(way.done, way.total)} />
        </div>
      )}
      {next && (
        <button
          type="button"
          className={s.next}
          style={subjectVar(subject(next.subjectId)?.color)}
          onClick={() => onShow(next.id)}
        >
          <SubjectIcon icon={subject(next.subjectId)?.icon ?? ''} />
          {t.today.nextTest(next.title, t.time.left(diffDays(today, next.date!)))}
        </button>
      )}
    </>
  );
}
