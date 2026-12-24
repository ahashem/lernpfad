import IconEdit from '@tabler/icons-react/icons/IconEdit';
import { useApp } from '../../app/context.ts';
import { diffDays, fromDay } from '../../domain/dates.ts';
import { hasFaces, isOver, isTest, safeSteps } from '../../domain/progress.ts';
import { offersTopics } from '../../domain/suggestions.ts';
import type { Goal } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { subjectVar } from '../Icon/SubjectIcon.tsx';
import { expectedWhen } from './expectedWhen.ts';
import s from './Goals.module.css';

export const typeName = (g: Goal, examWord: string): string =>
  g.typeLabel || (g.type === 'exam' ? examWord : t.goalType[g.type]);

function BannerText({ goal }: { goal: Goal }) {
  const { stage, subject, progress, canEdit, ctx } = useApp();
  const safe = hasFaces(goal) ? safeSteps(progress, goal) : null;
  const type = typeName(goal, stage.examWord);
  const when = goal.date
    ? t.common.date(fromDay(goal.date))
    : goal.type !== 'routine' &&
      (expectedWhen(goal, ctx.today) ?? (goal.windowText || t.time.open));
  return (
    <div className={s.text}>
      <h2>{goal.title}</h2>
      <p>
        {[subject(goal.subjectId)?.name, type, when, safe && t.goals.safe(safe.done, safe.total)]
          .filter(Boolean)
          .join(' · ')}
      </p>
      {goal.target && <p>{t.goals.target(goal.target)}</p>}
      {canEdit && (
        <>
          {goal.provisional && <p>{t.goals.provisional}</p>}
          {goal.placeholder && <p>{t.goals.placeholder}</p>}
          {goal.source && <p>{t.goals.source(goal.source)}</p>}
        </>
      )}
    </div>
  );
}

export function GoalBanner({
  goal,
  onEdit,
  onTopics,
  onLookBack,
}: {
  goal: Goal;
  onEdit: () => void;
  onTopics: () => void;
  onLookBack: () => void;
}) {
  const { ctx, subject, canEdit, data, suggestions } = useApp();
  const days = goal.date && goal.date >= ctx.today ? diffDays(ctx.today, goal.date) : null;
  const over = isOver(goal, ctx.today) && isTest(goal),
    hasResults = data.results.some((r) => r.goalId === goal.id);
  const of = subject(goal.subjectId),
    topics = canEdit && of && offersTopics(suggestions, goal, of, ctx.today);
  return (
    <div className={s.banner} style={subjectVar(of?.color)} data-on-color>
      <BannerText goal={goal} />
      {days !== null && <p className={s.left}>{t.time.left(days)}</p>}
      {over && (canEdit || hasResults) && (
        <button type="button" className={s.btn} onClick={onLookBack}>
          {t.goals.lookBack}
        </button>
      )}
      {topics && (
        <button type="button" className={s.lead} onClick={onTopics}>
          {t.goals.pickTopics}
        </button>
      )}
      {canEdit && (
        <button type="button" className={s.btn} onClick={onEdit}>
          <IconEdit size={20} aria-hidden />
          {t.common.edit}
        </button>
      )}
    </div>
  );
}
