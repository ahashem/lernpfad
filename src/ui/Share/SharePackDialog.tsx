import { useState } from 'react';
import { useApp, useWords } from '../../app/context.ts';
import { bySubject, carriesSteps, firstWeek, makePack } from '../../db/makePack.ts';
import { sharedSections } from '../../db/pathfile.ts';
import { isTypedDay } from '../../domain/dates.ts';
import { activeGoals, dueDay, isTest } from '../../domain/progress.ts';
import type { Goal, ID } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import shared from '../shared.module.css';
import { keyOf, PackList } from './PackList.tsx';
import { SendPack } from './SendPack.tsx';

const sendable = (g: Goal, steps: boolean) =>
  !carriesSteps(g, steps) || sharedSections(g).length > 0;
const inOrder = (goals: Goal[]) =>
  goals
    .filter((g) => g.type !== 'homework')
    .sort((a, b) => (dueDay(a) ?? '9').localeCompare(dueDay(b) ?? '9'));

/** A parent chooses tests and routines and passes them on as one pack. */
export function SharePackDialog({ onClose }: { onClose: () => void }) {
  const { data } = useApp();
  const { nickname, grade } = data.profile;
  const words = useWords(t.packSend);
  const current = inOrder(activeGoals(data)),
    earlier = inOrder(data.goals.filter((g) => g.shelvedIn));
  const [name, setName] = useState(() => t.packSend.proposedName(grade)),
    [typed, setTyped] = useState(''),
    // Off, because steps make a link several times as long.
    [steps, setSteps] = useState(false),
    // Small tasks often hold private things, so only tests start ticked.
    [ticked, setTicked] = useState<ReadonlySet<ID>>(
      () => new Set(current.filter(isTest).map((g) => g.id)),
    );
  const chosen = [...current, ...earlier].filter((g) => ticked.has(g.id) && sendable(g, steps));
  const start = isTypedDay(typed) ? typed : firstWeek(chosen);
  const several = { title: name.trim(), start, steps };

  const routines = current.filter((g) => g.type === 'routine');
  const tickRoutines = (on: boolean) => {
    const next = new Set(ticked);
    for (const { id } of routines) {
      if (on) next.add(id);
      else next.delete(id);
    }
    setTicked(next);
  };

  const list = (goals: Goal[], bare: boolean) => {
    const groups = bySubject(data.subjects, goals);
    const keys = groups.flatMap((group, i) => group.goals.map((g, j) => [keyOf(i, j), g] as const));
    return (
      <PackList
        pack={makePack(data, goals, several)}
        bare={bare}
        word={nickname}
        off={new Set(keys.filter(([, g]) => !ticked.has(g.id)).map(([key]) => key))}
        onChange={(off) => {
          const next = new Set(ticked);
          for (const [key, g] of keys) {
            if (off.has(key)) next.delete(g.id);
            else next.add(g.id);
          }
          setTicked(next);
        }}
        blocked={(_, goal) => (goal.sections?.length === 0 ? t.packSend.noSteps : undefined)}
        tag={() => null}
        above={() => null}
      />
    );
  };

  return (
    <Dialog title={t.packSend.button} onClose={onClose}>
      <p>{words.check}</p>
      <p className={shared.help}>{t.share.rights}</p>
      <label className={shared.field}>
        {t.packSend.name}
        <input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
      </label>
      <label className={shared.field}>
        {t.packSend.start}
        <input
          type="date"
          value={typed || (start ?? '')}
          onChange={(e) => setTyped(e.target.value)}
        />
      </label>
      <p className={shared.help}>{words.startHelp}</p>
      <label className={shared.check}>
        <input type="checkbox" checked={steps} onChange={(e) => setSteps(e.target.checked)} />
        {t.packSend.steps}
      </label>
      <p className={shared.help}>{t.packSend.stepsHelp}</p>
      {routines.length > 0 && (
        <label className={shared.check}>
          <input
            type="checkbox"
            checked={routines.every((g) => ticked.has(g.id))}
            onChange={(e) => tickRoutines(e.target.checked)}
          />
          {t.packSend.routines}
        </label>
      )}
      {list(current, false)}
      {earlier.length > 0 && (
        <details>
          <summary>{t.packSend.earlier(earlier.length)}</summary>
          {list(earlier, true)}
        </details>
      )}
      {chosen.length > 0 && several.title && (
        <SendPack
          pack={makePack(data, chosen, several)}
          nickname={nickname}
          tooBig={words.tooBig}
        />
      )}
    </Dialog>
  );
}
