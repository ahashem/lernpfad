import { useState, useTransition, type FormEvent } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt } from '../../app/feedback.ts';
import { defaultTitle, makeGoal, saveGoal } from '../../db/goals.ts';
import type { ID } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import shared from '../shared.module.css';

/** The next test from subject and date alone, without parent mode. A parent adds the topics later. */
export function TestDialog({
  subjectId,
  onClose,
}: {
  subjectId: ID | null;
  onClose: (goalId?: ID) => void;
}) {
  const { data, ctx, stage } = useApp();
  const subjects = data.subjects.filter((x) => !x.archived);
  const [subject, setSubject] = useState(subjectId ?? subjects[0]?.id ?? ''),
    [date, setDate] = useState(''),
    [error, setError] = useState(false),
    [saving, startSaving] = useTransition();
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const target = subjects.find((x) => x.id === subject);
    if (!target || date < ctx.today) {
      setError(true);
      return;
    }
    const goal = makeGoal({
      profileId: data.profile.id,
      subjectId: target.id,
      type: 'exam',
      title: defaultTitle('exam', target.name, stage.examWord),
      date,
    });
    if (await attempt(saveGoal(goal))) onClose(goal.id);
  };
  return (
    <Dialog title={t.goals.addTest(stage.examWord)} onClose={() => onClose()} dismissable={false}>
      <form
        className={shared.stack}
        noValidate
        onSubmit={(e) =>
          startSaving(async () => {
            await attempt(submit(e));
          })
        }
      >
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
          <label className={shared.field}>
            {t.editor.date}
            <input
              type="date"
              value={date}
              min={ctx.today}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
        </div>
        {error && (
          <p className={shared.error} role="alert">
            {t.goals.needDate}
          </p>
        )}
        <div className={shared.end}>
          <button type="submit" className={shared.primary} disabled={saving}>
            {t.homework.save}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
