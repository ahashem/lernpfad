import { useState, useTransition } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt, toast } from '../../app/feedback.ts';
import { adoptPack, hasAlready, ownSubject } from '../../db/adopt.ts';
import type { Pack, PackSubject } from '../../db/packSchema.ts';
import { fromDay, isTypedDay } from '../../domain/dates.ts';
import { isOver } from '../../domain/progress.ts';
import type { ID } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import { choicesOf, isEveryDay } from './choices.ts';
import { keyOf, PackList } from './PackList.tsx';
import { counted } from './PackPreview.tsx';
import { RowPlan } from './RowPlan.tsx';

/** The value of the choice for a new subject. No ID is empty. */
const NEW = '';

/** Routines for every day do not count against the week plan, so only the first starts ticked. */
const laterEveryDay = (pack: Pack): Set<string> =>
  new Set(
    pack.subjects
      .flatMap((s, i) => s.goals.map((goal, j) => ({ goal, key: keyOf(i, j) })))
      .filter((x) => isEveryDay(x.goal))
      .slice(1)
      .map((x) => x.key),
  );

/** Takes a whole pack, or the ticked parts of it. */
export function AdoptPack({ pack, onDone }: { pack: Pack; onDone: () => void }) {
  const { data, ctx, stage } = useApp();
  const [picked, setPicked] = useState<Record<number, ID>>({}),
    [off, setOff] = useState<ReadonlySet<string>>(() => laterEveryDay(pack)),
    [days, setDays] = useState<Record<string, number[]>>({}),
    [start, setStart] = useState(ctx.today),
    [saving, startSaving] = useTransition();
  /** Undefined for what belongs to no subject, null for a new subject. */
  const target = (entry: PackSubject, i: number): ID | null | undefined => {
    if (!entry.name) return undefined;
    const id = picked[i] ?? ownSubject(data.subjects, entry)?.id ?? NEW;
    return id === NEW ? null : id;
  };
  // While a date is still being typed, week 1 stays this week.
  const week1 = isTypedDay(start) ? start : ctx.today;
  const targets = pack.subjects.map(target);
  const choices = choicesOf(
    pack,
    data,
    { off, picked: days, start: week1, targets },
    { today: ctx.today, perDay: stage.planPerDay },
  );
  const parts = pack.subjects.map((entry, i) => ({
    entry,
    subjectId: targets[i] ?? null,
    goals: choices
      .filter((c) => c.subject === i && c.taken)
      .map(({ goal, plan }) => ({ goal, ...(plan ? { weekdays: plan.days } : {}) })),
  }));
  const choiceAt = (i: number, j: number) => choices.find((c) => c.key === keyOf(i, j))!;
  const chosen = counted(parts.flatMap((p) => p.goals.map((c) => c.goal)));
  const what = [chosen.slice(0, -1).join(', '), chosen.at(-1)].filter(Boolean).join(t.adopt.and);

  const above = (i: number) => {
    const entry = pack.subjects[i]!;
    const id = target(entry, i);
    if (id === undefined || !entry.goals.length) return null;
    const matched = ownSubject(data.subjects, entry);
    const entered = data.goals.filter(
      (g) =>
        g.subjectId === id &&
        g.type !== 'routine' &&
        g.type !== 'homework' &&
        !isOver(g, ctx.today) &&
        !entry.goals.some((x) => hasAlready([g], id, x)),
    );
    return (
      <>
        <label className={shared.field}>
          {t.editor.subject}
          <select value={id ?? NEW} onChange={(e) => setPicked({ ...picked, [i]: e.target.value })}>
            {data.subjects
              .filter((x) => !x.archived || x === matched)
              .map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            <option value={NEW}>{t.adopt.create}</option>
          </select>
        </label>
        {entered.length > 0 && (
          <p className={shared.help}>
            {t.adopt.entered(
              entered.map((g) =>
                g.date ? t.adopt.on(g.title, t.common.date(fromDay(g.date))) : g.title,
              ),
            )}
          </p>
        )}
      </>
    );
  };

  return (
    <>
      <p className={shared.help}>{t.adopt.rest}</p>
      {choices.some((c) => c.monday && !c.already && !off.has(c.key)) && (
        <label className={shared.field}>
          {t.adopt.week1}
          <input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
      )}
      <PackList
        pack={pack}
        off={off}
        onChange={setOff}
        blocked={(i, goal) => choiceAt(i, pack.subjects[i]!.goals.indexOf(goal)).why}
        tag={(i) =>
          pack.subjects[i]!.goals.length > 0 &&
          target(pack.subjects[i]!, i) === null && (
            <span className={shared.help}>({t.adopt.isNew})</span>
          )
        }
        above={above}
        under={(i, j) => (
          <RowPlan
            row={choiceAt(i, j)}
            byHand={!!days[keyOf(i, j)]}
            off={off.has(keyOf(i, j))}
            onPick={(picked) => setDays({ ...days, [keyOf(i, j)]: picked.sort((a, b) => a - b) })}
          />
        )}
      />
      <button
        type="button"
        className={shared.primary}
        disabled={!what || saving}
        onClick={() =>
          startSaving(async () => {
            if (!(await attempt(adoptPack(data.profile.id, pack, parts, week1)))) return;
            toast(t.adopt.done);
            onDone();
          })
        }
      >
        {what ? t.adopt.confirm(what) : t.pack.confirm}
      </button>
    </>
  );
}
