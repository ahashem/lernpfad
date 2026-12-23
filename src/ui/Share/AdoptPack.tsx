import { useState, useTransition } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt, toast } from '../../app/feedback.ts';
import { adoptPack, hasAlready, ownSubject } from '../../db/adopt.ts';
import type { Pack, PackSubject } from '../../db/packSchema.ts';
import { fromDay } from '../../domain/dates.ts';
import { isOver } from '../../domain/progress.ts';
import type { ID } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import { keyOf, PackList } from './PackList.tsx';
import { counted } from './PackPreview.tsx';

/** The value of the choice for a new subject. No ID is empty. */
const NEW = '';

/** Takes a whole pack, or the ticked parts of it. */
export function AdoptPack({ pack, onDone }: { pack: Pack; onDone: () => void }) {
  const { data, ctx } = useApp();
  const [picked, setPicked] = useState<Record<number, ID>>({}),
    [off, setOff] = useState<ReadonlySet<string>>(new Set()),
    [saving, startSaving] = useTransition();
  /** Undefined for what belongs to no subject, null for a new subject. */
  const target = (entry: PackSubject, i: number): ID | null | undefined => {
    if (!entry.name) return undefined;
    const id = picked[i] ?? ownSubject(data.subjects, entry)?.id ?? NEW;
    return id === NEW ? null : id;
  };
  const parts = pack.subjects.map((entry, i) => {
    const subjectId = target(entry, i);
    const goals = entry.goals.filter(
      (g, j) => !off.has(keyOf(i, j)) && !hasAlready(data.goals, subjectId, g),
    );
    return { entry, subjectId: subjectId ?? null, goals };
  });
  const chosen = counted(parts.flatMap((p) => p.goals));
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
      <PackList
        pack={pack}
        off={off}
        onChange={setOff}
        blocked={(i, goal) =>
          hasAlready(data.goals, target(pack.subjects[i]!, i), goal) ? t.adopt.already : undefined
        }
        tag={(i) =>
          pack.subjects[i]!.goals.length > 0 &&
          target(pack.subjects[i]!, i) === null && (
            <span className={shared.help}>({t.adopt.isNew})</span>
          )
        }
        above={above}
      />
      <button
        type="button"
        className={shared.primary}
        disabled={!what || saving}
        onClick={() =>
          startSaving(async () => {
            if (!(await attempt(adoptPack(data.profile.id, pack, parts)))) return;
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
