import { useState } from 'react';
import { useApp, useWords } from '../../app/context.ts';
import { attempt, toast } from '../../app/feedback.ts';
import { previewUndo, undoAdoption, type UndoPreview } from '../../db/adopt.ts';
import type { Goal, ID, Profile } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import shared from '../shared.module.css';
import { ParentGate } from './ParentGate.tsx';
import s from './Share.module.css';

function Lines({ title, lines }: { title: string; lines: string[] }) {
  return (
    lines.length > 0 && (
      <>
        <p>{title}</p>
        <ul className={s.tasks}>
          {lines.map((line, i) => (
            // Two entries may read the same, and the list never changes.
            <li key={`${i} ${line}`}>{line}</li>
          ))}
        </ul>
      </>
    )
  );
}

function Effects({ preview }: { preview: UndoPreview }) {
  const { gone, kept, removed, shelved, subjects } = preview;
  const words = useWords(t.undo);
  const named = (g: Goal) => {
    const subject = subjects.find((x) => x.id === g.subjectId);
    return subject ? `${subject.name}: ${g.title}` : g.title;
  };
  const sorted = (goals: Goal[]) =>
    goals.map(named).sort((a, b) => a.localeCompare(b, 'de', { numeric: true }));
  const goes = [
    ...sorted(gone),
    ...removed.map((x) => t.undo.subject(x.name)),
    ...shelved.map((x) => t.undo.shelved(x.name)),
  ];
  return (
    <>
      {goes.length === 0 && <p>{t.undo.nothing}</p>}
      <Lines title={t.undo.goes} lines={goes} />
      <Lines title={words.stays} lines={sorted(kept)} />
    </>
  );
}

interface Props {
  shelfId: ID;
  title: string;
  profile: Profile;
  at: number;
}
/** One child that took something over from this pack, with the way back. */
export function Adopted({ shelfId, title, profile, at }: Props) {
  const { data, parent, canEdit } = useApp();
  const [preview, setPreview] = useState<UndoPreview | null>(null);
  // Without a gate a child edits their own things only.
  const allowed = parent || (canEdit && profile.id === data.profile.id);
  const ask = async () => setPreview(await previewUndo(shelfId, profile.id));
  const confirm = async () => {
    await undoAdoption(shelfId, profile.id);
    setPreview(null);
    toast(t.undo.done);
  };
  return (
    <div className={shared.row}>
      <p>{t.undo.taken(profile.nickname, at)}</p>
      <button
        type="button"
        className={shared.ghost}
        aria-label={t.undo.actionFor(profile.nickname, title)}
        onClick={() => void attempt(ask())}
      >
        {t.undo.action}
      </button>
      {preview && (
        <Dialog title={t.undo.ask(profile.nickname)} onClose={() => setPreview(null)}>
          <Effects preview={preview} />
          {allowed ? (
            <div className={shared.end}>
              <button
                type="button"
                className={shared.primary}
                onClick={() => void attempt(confirm())}
              >
                {t.undo.action}
              </button>
            </div>
          ) : (
            <ParentGate />
          )}
        </Dialog>
      )}
    </div>
  );
}
