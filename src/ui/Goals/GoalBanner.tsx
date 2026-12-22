import IconEdit from '@tabler/icons-react/icons/IconEdit';
import IconPlus from '@tabler/icons-react/icons/IconPlus';
import { useApp } from '../../app/context.ts';
import { diffDays, fromDay } from '../../domain/dates.ts';
import { hasFaces, isOver, isTest, safeSteps } from '../../domain/progress.ts';
import type { Goal } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { subjectVar } from '../Icon/SubjectIcon.tsx';
import shared from '../shared.module.css';
import s from './Goals.module.css';

export const typeName = (g: Goal, examWord: string): string =>
  g.typeLabel || (g.type === 'exam' ? examWord : t.goalType[g.type]);

function BannerText({ goal }: { goal: Goal }) {
  const { stage, subject, progress, canEdit } = useApp();
  const safe = hasFaces(goal) ? safeSteps(progress, goal) : null;
  const type = typeName(goal, stage.examWord);
  const when = goal.date
    ? t.common.date(fromDay(goal.date))
    : goal.type !== 'routine' && (goal.windowText || t.time.open);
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
  onLookBack,
}: {
  goal: Goal;
  onEdit: () => void;
  onLookBack: () => void;
}) {
  const { ctx, subject, canEdit, data } = useApp();
  const days = goal.date && goal.date >= ctx.today ? diffDays(ctx.today, goal.date) : null;
  const over = isOver(goal, ctx.today) && isTest(goal),
    hasResults = data.results.some((r) => r.goalId === goal.id);
  return (
    <div className={s.banner} style={subjectVar(subject(goal.subjectId)?.color)} data-on-color>
      <BannerText goal={goal} />
      {days !== null && <p className={s.left}>{t.time.left(days)}</p>}
      {over && (canEdit || hasResults) && (
        <button type="button" className={s.btn} onClick={onLookBack}>
          {t.goals.lookBack}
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

export function EmptyGoals({ onAdd }: { onAdd: () => void }) {
  const { canEdit, stage } = useApp();
  const childText = stage.childTests ? t.goals.emptyTest : t.goals.emptyChild;
  return (
    <div className={`${shared.panel} ${s.empty}`}>
      <h2>
        <span data-marker>{t.goals.empty}</span>
      </h2>
      <p>{canEdit ? t.goals.emptyParent : childText}</p>
      {(canEdit || stage.childTests) && (
        <button type="button" className={shared.primary} onClick={onAdd}>
          <IconPlus size={20} aria-hidden />
          {canEdit ? t.goals.add : t.goals.addTest(stage.examWord)}
        </button>
      )}
    </div>
  );
}
