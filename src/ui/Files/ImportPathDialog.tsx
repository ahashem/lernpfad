import { useState, useTransition } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt, toast } from '../../app/feedback.ts';
import { saveGoal } from '../../db/goals.ts';
import { goalFromPath, readPath } from '../../db/pathfile.ts';
import type { PathGoal } from '../../db/schema.ts';
import type { ID } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import shared from '../shared.module.css';
import { FilePick } from './FilePick.tsx';

export function ImportPathDialog({ onClose }: { onClose: () => void }) {
  const { data } = useApp();
  const subjects = data.subjects.filter((x) => !x.archived);
  const [path, setPath] = useState<PathGoal | null>(null),
    [subject, setSubject] = useState<ID>(subjects[0]?.id ?? ''),
    [date, setDate] = useState(''),
    [saving, startSaving] = useTransition();
  const { grade: forGrade = 0 } = path ?? {};
  const steps = path?.sections.flatMap((x) => x.steps) ?? [];
  const pick = (p: PathGoal) => {
    setPath(p);
    setSubject(
      (subjects.find((x) => x.key === p.subjectKey || x.name === p.subjectName) ?? subjects[0])
        ?.id ?? '',
    );
  };
  const apply = async () => {
    const goal = goalFromPath(path!, data.profile.id, subject, date || null);
    if (!(await attempt(saveGoal(goal)))) return;
    toast(t.importPath.done);
    onClose();
  };
  return (
    <Dialog title={t.importPath.title} onClose={onClose}>
      <FilePick read={readPath} onRead={pick} />
      {path && (
        <>
          <div className={shared.panel}>
            <p>
              <b>{path.title}</b> ({t.goalType[path.type]})
              {path.subjectName ? `, ${path.subjectName}` : ''}
            </p>
            <p className={shared.help}>
              {forGrade ? `${t.importPath.forGrade(forGrade)}. ` : ''}
              {t.importPath.steps(
                steps.length,
                steps.reduce((a, x) => a + x.tasks.length, 0),
              )}
              {path.source ? `. ${t.goals.source(path.source)}` : ''}
            </p>
            <ol className={shared.numbered}>
              {steps.map((x, i) => (
                <li key={i}>{x.title}</li>
              ))}
            </ol>
          </div>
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
              {t.importPath.confirm}
            </button>
          </div>
        </>
      )}
    </Dialog>
  );
}
