import IconPlus from '@tabler/icons-react/icons/IconPlus';
import { useState } from 'react';
import { useApp } from '../../app/context.ts';
import { diffDays, fromDay } from '../../domain/dates.ts';
import { complete, countGoal, isOver, type Progress } from '../../domain/progress.ts';
import type { Day, Goal, ID } from '../../domain/types.ts';
import { isGoalLocked } from '../../domain/unlock.ts';
import { t } from '../../i18n/index.ts';
import { SubjectIcon, subjectVar } from '../Icon/SubjectIcon.tsx';
import s from './Goals.module.css';

const LATER_DAYS = 30;
type Group = 'main' | 'routine' | 'later' | 'over' | 'shelved';
const isDone = (g: Goal, p: Progress, today: Day): boolean =>
  g.doneAt !== undefined || complete(countGoal(p, g, today));

export function groupOf(g: Goal, p: Progress, today: Day): Group {
  if (g.shelvedIn) return 'shelved';
  const isPast = g.date !== null && g.date < today;
  if (isOver(g, today) || (g.type === 'project' && isPast && isDone(g, p, today))) return 'over';
  if (g.type === 'routine') return 'routine';
  if (g.date ? diffDays(today, g.date) > LATER_DAYS : isGoalLocked(g, today)) return 'later';
  return 'main';
}

function goalWhen(g: Goal, p: Progress, today: Day): string {
  if (g.shelvedIn) return t.schoolYear.name(g.shelvedIn);
  if (groupOf(g, p, today) === 'over') return isDone(g, p, today) ? t.time.done : t.time.over;
  if (g.type === 'routine')
    return g.startsOn && g.startsOn > today
      ? t.time.from(t.common.date(fromDay(g.startsOn)))
      : t.time[g.repeat];
  if (g.date && g.date < today) return t.time.stillOpen;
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
    shelved: [] as Goal[],
  };
  for (const g of goals) groups[groupOf(g, progress, ctx.today)].push(g);
  const chip = (g: Goal) => {
    const c = countGoal(progress, g, ctx.today),
      when = goalWhen(g, progress, ctx.today);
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
    { key: 'over' as const, label: t.goals.over },
    { key: 'shelved' as const, label: t.goals.shelved },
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
