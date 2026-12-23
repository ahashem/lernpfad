import IconChevronRight from '@tabler/icons-react/icons/IconChevronRight';
import IconEdit from '@tabler/icons-react/icons/IconEdit';
import IconPlus from '@tabler/icons-react/icons/IconPlus';
import { useState, type CSSProperties } from 'react';
import { useApp } from '../../app/context.ts';
import { shareOn } from '../../config/flags.ts';
import { SHELF_PATH } from '../../config/paths.ts';
import { diffDays, fromDay } from '../../domain/dates.ts';
import {
  complete,
  countGoal,
  dueDay,
  isOver,
  openableGoals,
  type Progress,
} from '../../domain/progress.ts';
import { isOwnEntry } from '../../domain/today.ts';
import type { Day, Goal, ID } from '../../domain/types.ts';
import { isGoalLocked } from '../../domain/unlock.ts';
import { t } from '../../i18n/index.ts';
import { SharePackDialog } from '../Share/SharePackDialog.tsx';
import { SubjectIcon, subjectVar } from '../Icon/SubjectIcon.tsx';
import shared from '../shared.module.css';
import { expectedWhen } from './expectedWhen.ts';
import s from './Goals.module.css';

const LATER_DAYS = 30;
type Group = 'soon' | 'routine' | 'later' | 'over' | 'shelved';
const isDone = (g: Goal, p: Progress, today: Day): boolean =>
  g.doneAt !== undefined || complete(countGoal(p, g, today));

export function groupOf(g: Goal, p: Progress, today: Day): Group {
  if (g.shelvedIn) return 'shelved';
  const isPast = g.date !== null && g.date < today;
  if (isOver(g, today) || (g.type === 'project' && isPast && isDone(g, p, today))) return 'over';
  if (g.type === 'routine') return 'routine';
  if (g.date ? diffDays(today, g.date) > LATER_DAYS : isGoalLocked(g, today)) return 'later';
  return 'soon';
}

function goalWhen(g: Goal, p: Progress, today: Day): string {
  // An unfinished goal of an earlier year never reads as done.
  if (g.shelvedIn) return t.schoolYear.name(g.shelvedIn);
  if (groupOf(g, p, today) === 'over') {
    // Closing a plan entry takes it out of the week. Nothing was finished.
    if (isOwnEntry(g)) return t.plan.removed;
    return isDone(g, p, today) ? t.time.done : t.time.over;
  }
  if (g.type === 'routine') {
    if (g.startsOn && g.startsOn > today) return t.time.from(t.common.date(fromDay(g.startsOn)));
    return g.weekdays?.map((i) => t.common.weekdaysShort[i]).join(', ') ?? t.time[g.repeat];
  }
  if (g.date && g.date < today) return t.time.stillOpen;
  if (g.date) return t.time.left(diffDays(today, g.date));
  return expectedWhen(g, today) ?? (g.windowText || t.time.open);
}

function GoalRow({ goal, onOpen, onEdit }: { goal: Goal; onOpen: () => void; onEdit: () => void }) {
  const { ctx, progress, subject, canEdit } = useApp();
  const { done, total } = countGoal(progress, goal, ctx.today),
    of = subject(goal.subjectId);
  return (
    <li className={s.row} style={subjectVar(of?.color)}>
      <button type="button" className={s.open} onClick={onOpen}>
        <SubjectIcon icon={of?.icon ?? ''} />
        <span className={s.name}>
          <b>{goal.title}</b>
          <small>{goalWhen(goal, progress, ctx.today)}</small>
          <span className="sr-only">{t.goals.progress(done, total)}</span>
        </span>
        <span className={s.meter} aria-hidden="true">
          <span style={{ '--part': total ? done / total : 0 } as CSSProperties} />
        </span>
        <IconChevronRight size={22} aria-hidden />
      </button>
      {canEdit && (
        <button
          type="button"
          className={s.edit}
          aria-label={t.goals.edit(goal.title)}
          onClick={onEdit}
        >
          <IconEdit size={20} aria-hidden />
        </button>
      )}
    </li>
  );
}

function SubjectFilter({
  selected,
  onSelect,
}: {
  selected: ID | null;
  onSelect: (id: ID | null) => void;
}) {
  const { data } = useApp();
  return (
    <div className={s.filter} role="group" aria-label={t.subjects.title}>
      <button type="button" aria-pressed={selected === null} onClick={() => onSelect(null)}>
        {t.allSubjects}
      </button>
      {data.subjects
        .filter((x) => !x.archived)
        .map((x) => (
          <button
            key={x.id}
            type="button"
            style={subjectVar(x.color)}
            aria-pressed={selected === x.id}
            onClick={() => onSelect(x.id)}
          >
            <SubjectIcon icon={x.icon} />
            {x.name}
          </button>
        ))}
    </div>
  );
}

/** The page "Meine Ziele": every goal, one tap from its path or its tasks. */
export function GoalList({
  subjectId,
  onSubject,
  onOpen,
  onEdit,
  onAdd,
}: {
  subjectId: ID | null;
  onSubject: (id: ID | null) => void;
  onOpen: (goal: Goal) => void;
  onEdit: (goal: Goal) => void;
  onAdd: () => void;
}) {
  const { data, ctx, progress, canEdit, stage } = useApp();
  const [sharing, setSharing] = useState(false);
  const groups: Record<Group, Goal[]> = { soon: [], routine: [], later: [], over: [], shelved: [] };
  const goals = openableGoals(data).filter((g) => !subjectId || g.subjectId === subjectId);
  for (const g of goals.sort((a, b) => (dueDay(a) ?? '9').localeCompare(dueDay(b) ?? '9')))
    groups[groupOf(g, progress, ctx.today)].push(g);
  const rows = (group: Group) => (
    <ol className={s.rows}>
      {groups[group].map((g) => (
        <GoalRow key={g.id} goal={g} onOpen={() => onOpen(g)} onEdit={() => onEdit(g)} />
      ))}
    </ol>
  );
  const part = (group: 'soon' | 'routine' | 'later') =>
    groups[group].length > 0 && (
      <section>
        <h3>{t.goals[group]}</h3>
        {rows(group)}
      </section>
    );
  return (
    <div className={s.page}>
      <div className={s.head}>
        <h2>{t.goals.title}</h2>
        <SubjectFilter selected={subjectId} onSelect={onSubject} />
        {(canEdit || stage.childTests) && (
          <button type="button" className={shared.primary} onClick={onAdd}>
            <IconPlus size={20} aria-hidden />
            {canEdit ? t.goals.add : t.goals.addTest(stage.examWord)}
          </button>
        )}
      </div>
      {shareOn() && (
        <div className={shared.row}>
          <a className={shared.btn} href={`#${SHELF_PATH}`}>
            {t.shelf.title}
          </a>
          {canEdit && (
            <button type="button" className={shared.btn} onClick={() => setSharing(true)}>
              {t.packSend.button}
            </button>
          )}
        </div>
      )}
      {sharing && <SharePackDialog onClose={() => setSharing(false)} />}
      {goals.length === 0 && <p>{t.goals.empty}</p>}
      <div className={s.columns}>
        {part('soon')}
        <div>
          {part('routine')}
          {part('later')}
          {(['over', 'shelved'] as const).map(
            (group) =>
              groups[group].length > 0 && (
                <details key={group}>
                  <summary>{t.goals[group](groups[group].length)}</summary>
                  {rows(group)}
                </details>
              ),
          )}
        </div>
      </div>
    </div>
  );
}
