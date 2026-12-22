import IconEdit from '@tabler/icons-react/icons/IconEdit';
import IconPlus from '@tabler/icons-react/icons/IconPlus';
import { useApp } from '../../app/context.ts';
import { fromDay } from '../../domain/dates.ts';
import { hasFaces, isOver, isTest, safeSteps } from '../../domain/progress.ts';
import type { Goal } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { SubjectGlyph, subjectVar } from '../Icon/SubjectIcon.tsx';
import shared from '../shared.module.css';
import s from './Goals.module.css';

function BannerText({ goal }: { goal: Goal }) {
  const { stage, subject, canEdit } = useApp();
  const type = goal.typeLabel || (goal.type === 'exam' ? stage.examWord : t.goalType[goal.type]);
  const when = goal.date
    ? t.common.date(fromDay(goal.date))
    : goal.type !== 'routine' && (goal.windowText || t.time.open);
  return (
    <div className={s.text}>
      <p>{[subject(goal.subjectId)?.name, type, when].filter(Boolean).join(' · ')}</p>
      <h2>{goal.title}</h2>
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
  const { ctx, progress, subject, canEdit, data } = useApp();
  const sub = subject(goal.subjectId),
    safe = safeSteps(progress, goal);
  const over = isOver(goal, ctx.today) && isTest(goal),
    hasResults = data.results.some((r) => r.goalId === goal.id);
  return (
    <div className={s.banner} style={subjectVar(sub?.color)} data-on-color>
      <SubjectGlyph icon={sub?.icon ?? ''} size={130} className={s.water} />
      <BannerText goal={goal} />
      {hasFaces(goal) && <p className={s.safe}>{t.goals.safe(safe.done, safe.total)}</p>}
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
  const { canEdit } = useApp();
  return (
    <div className={`${shared.panel} ${s.empty}`}>
      <h2>
        <span data-marker>{t.goals.empty}</span>
      </h2>
      <p>{canEdit ? t.goals.emptyParent : t.goals.emptyChild}</p>
      {canEdit && (
        <button type="button" className={shared.primary} onClick={onAdd}>
          <IconPlus size={20} aria-hidden />
          {t.goals.add}
        </button>
      )}
    </div>
  );
}
