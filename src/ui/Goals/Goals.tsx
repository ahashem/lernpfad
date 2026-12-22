import IconEdit from '@tabler/icons-react/icons/IconEdit';
import IconPlus from '@tabler/icons-react/icons/IconPlus';
import { useState } from 'react';
import { useApp } from '../../app/context.ts';
import { diffDays, fromDay } from '../../domain/dates.ts';
import { countGoal, hasFaces, isOver, isTest, safeSteps } from '../../domain/progress.ts';
import type { Day, Goal, ID } from '../../domain/types.ts';
import { isGoalLocked } from '../../domain/unlock.ts';
import { t } from '../../i18n/index.ts';
import { SubjectGlyph, SubjectIcon, subjectVar } from '../Icon/SubjectIcon.tsx';
import shared from '../shared.module.css';
import s from './Goals.module.css';

const LATER_DAYS = 30;
type Group = 'main' | 'routine' | 'later' | 'over';
export function groupOf(g: Goal, today: Day): Group {
  if (isOver(g, today)) return 'over';
  if (g.type === 'routine') return 'routine';
  if (g.date ? diffDays(today, g.date) > LATER_DAYS : isGoalLocked(g, today)) return 'later';
  return 'main';
}

export function goalWhen(g: Goal, today: Day): string {
  if (isOver(g, today)) return t.time.done;
  if (g.type === 'routine')
    return g.startsOn && g.startsOn > today
      ? t.time.from(t.common.date(fromDay(g.startsOn)))
      : t.time[g.repeat];
  if (g.type === 'homework' && g.date && g.date < today) return t.time.stillOpen;
  return g.date ? t.time.left(diffDays(today, g.date)) : g.windowText || t.time.open;
}

function Ring({ part }: { part: number }) {
  const r = 15,
    c = 2 * Math.PI * r;
  return (
    <svg className={s.ring} viewBox="0 0 38 38" aria-hidden="true">
      <circle cx="19" cy="19" r={r} fill="none" stroke="var(--c-line)" strokeWidth="5" />
      {part > 0 && (
        <circle
          cx="19"
          cy="19"
          r={r}
          fill="none"
          stroke="var(--subject)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={`${c * part} ${c}`}
          transform="rotate(-90 19 19)"
        />
      )}
    </svg>
  );
}

export function GoalChips({
  goals,
  selected,
  onSelect,
  onAdd,
}: {
  goals: Goal[];
  selected: ID | null;
  onSelect: (id: ID) => void;
  onAdd: () => void;
}) {
  const { ctx, progress, subject, canEdit } = useApp();
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const groups = {
    main: [] as Goal[],
    routine: [] as Goal[],
    later: [] as Goal[],
    over: [] as Goal[],
  };
  for (const g of goals) groups[groupOf(g, ctx.today)].push(g);
  const chip = (g: Goal) => {
    const c = countGoal(progress, g, ctx.today),
      when = goalWhen(g, ctx.today);
    return (
      <li key={g.id}>
        <button
          type="button"
          className={s.chip}
          style={subjectVar(subject(g.subjectId)?.color)}
          aria-current={g.id === selected ? 'true' : undefined}
          onClick={() => onSelect(g.id)}
        >
          <SubjectIcon icon={subject(g.subjectId)?.icon ?? ''} />
          <Ring part={c.total ? c.done / c.total : 0} />
          <span>
            <b>{g.title}</b>
            <small>{when}</small>
            <span className="sr-only">{t.goals.progress(c.done, c.total)}</span>
          </span>
        </button>
      </li>
    );
  };
  const folded = [
    { key: 'routine' as const, label: t.goals.routines },
    { key: 'later' as const, label: t.goals.later },
    { key: 'over' as const, label: t.goals.finished },
  ].filter((f) => groups[f.key].length > 0);
  return (
    <div className={s.chips} role="group" aria-label={t.goals.title}>
      <ul>
        {groups.main.map(chip)}
        {folded.flatMap((f) =>
          groups[f.key].filter((g) => open[f.key] || g.id === selected).map(chip),
        )}
        {folded.map((f) => (
          <li key={f.key}>
            <button
              type="button"
              className={s.toggle}
              aria-expanded={!!open[f.key]}
              onClick={() => setOpen({ ...open, [f.key]: !open[f.key] })}
            >
              {f.label(groups[f.key].length)}
            </button>
          </li>
        ))}
        {canEdit && (
          <li>
            <button type="button" className={s.toggle} onClick={onAdd}>
              <IconPlus size={20} aria-hidden />
              {t.goals.add}
            </button>
          </li>
        )}
      </ul>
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
  const { ctx, progress, stage, subject, canEdit, data } = useApp();
  const sub = subject(goal.subjectId),
    safe = safeSteps(progress, goal);
  const type = goal.typeLabel || (goal.type === 'exam' ? stage.examWord : t.goalType[goal.type]);
  const over = isOver(goal, ctx.today) && isTest(goal),
    hasResults = data.results.some((r) => r.goalId === goal.id);
  return (
    <div className={s.banner} style={subjectVar(sub?.color)} data-on-color>
      <SubjectGlyph icon={sub?.icon ?? ''} size={130} className={s.water} />
      <div className={s.text}>
        <p>
          {sub?.name} · {type}
          {goal.date
            ? ` · ${t.common.date(fromDay(goal.date))}`
            : goal.type === 'routine'
              ? ''
              : ` · ${goal.windowText || t.time.open}`}
        </p>
        <h2>{goal.title}</h2>
        {goal.target && <p>{t.goals.target(goal.target)}</p>}
        {canEdit && goal.provisional && <p>{t.goals.provisional}</p>}
        {canEdit && goal.placeholder && <p>{t.goals.placeholder}</p>}
        {canEdit && goal.source && <p>{t.goals.source(goal.source)}</p>}
      </div>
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
