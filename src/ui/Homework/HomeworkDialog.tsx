import { useState, useTransition, type FormEvent } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt } from '../../app/feedback.ts';
import { addHomework } from '../../db/actions.ts';
import { makeHomework } from '../../db/goals.ts';
import { addDays } from '../../domain/dates.ts';
import type { ID } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import shared from '../shared.module.css';

/** Homework in a few seconds. Children may use it without parent mode: it is their own note. */
export function HomeworkDialog({
  subjectId,
  onClose,
}: {
  subjectId: ID | null;
  onClose: (goalId?: ID) => void;
}) {
  const { data, ctx } = useApp();
  const subjects = data.subjects.filter((x) => !x.archived),
    tomorrow = addDays(ctx.today, 1);
  const [subject, setSubject] = useState(subjectId ?? subjects[0]?.id ?? ''),
    [text, setText] = useState(''),
    [due, setDue] = useState(tomorrow),
    [error, setError] = useState(false),
    [saving, startSaving] = useTransition();
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const target = subjects.find((x) => x.id === subject);
    if (!text.trim() || !target) {
      setError(true);
      return;
    }
    const goal = makeHomework(data.profile.id, target, text.trim(), due || tomorrow);
    if (await attempt(addHomework(goal, ctx.today))) onClose(goal.id);
  };
  return (
    <Dialog title={t.homework.title} onClose={() => onClose()} dismissable={false}>
      <form
        className={shared.stack}
        onSubmit={(e) =>
          startSaving(async () => {
            await attempt(submit(e));
          })
        }
      >
        <label className={shared.field}>
          {t.homework.what}
          <input
            value={text}
            maxLength={200}
            placeholder={t.homework.placeholder}
            onChange={(e) => setText(e.target.value)}
            autoFocus
          />
        </label>
        <div className={shared.grid}>
          <label className={shared.field}>
            {t.homework.subject}
            <select value={subject} onChange={(e) => setSubject(e.target.value)}>
              {subjects.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <label className={shared.field}>
            {t.homework.due}
            <input
              type="date"
              value={due}
              min={ctx.today}
              onChange={(e) => setDue(e.target.value)}
            />
          </label>
        </div>
        {error && (
          <p className={shared.error} role="alert">
            {t.homework.need}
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
