import { useState, useTransition } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt, toast } from '../../app/feedback.ts';
import { saveGoal } from '../../db/goals.ts';
import { goalFromPath, matchSubject } from '../../db/pathfile.ts';
import type { PathGoal } from '../../db/schema.ts';
import type { Goal } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';

/** Takes a shared goal over as an own one: the subject, the date and the button. */
export function AdoptPath({
  path,
  confirm,
  onDone,
  save = saveGoal,
}: {
  path: PathGoal;
  confirm: string;
  onDone: () => void;
  save?: (goal: Goal) => Promise<void>;
}) {
  const { data } = useApp();
  const subjects = data.subjects.filter((x) => !x.archived);
  const [subject, setSubject] = useState(() => matchSubject(subjects, path)),
    [date, setDate] = useState(''),
    [saving, startSaving] = useTransition();
  const apply = async () => {
    const goal = goalFromPath(path, data.profile.id, subject, date || null);
    if (!(await attempt(save(goal)))) return;
    toast(t.importPath.done);
    onDone();
  };
  return (
    <>
      <div className={shared.grid}>
        <label className={shared.field}>
          {t.editor.subject}
          <select value={subject} onChange={(e) => setSubject(e.target.value)}>
            {subjects.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        {path.type !== 'routine' && (
          <label className={shared.field}>
            {t.editor.date}
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
        )}
      </div>
      <div className={shared.end}>
        <button
          type="button"
          className={shared.primary}
          disabled={!subject || saving}
          onClick={() =>
            startSaving(async () => {
              await attempt(apply());
            })
          }
        >
          {confirm}
        </button>
      </div>
    </>
  );
}
