import { useState, useTransition, type FormEvent } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt, toast } from '../../app/feedback.ts';
import { addPlanEntry, makePlanEntry } from '../../db/goals.ts';
import { planDays } from '../../domain/today.ts';
import type { ID } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import shared from '../shared.module.css';
import s from './PlanDialog.module.css';
import { PlanEntries } from './PlanEntries.tsx';

/** What the form already holds when it opens. */
export interface PlanStart {
  title: string;
  subjectId?: ID;
}

/** One small thing for every week: what, for which subject, and on which days. */
export function PlanDialog({ start, onClose }: { start?: PlanStart; onClose: () => void }) {
  const { data, ctx, stage } = useApp();
  const [title, setTitle] = useState(start?.title ?? ''),
    [subjectId, setSubject] = useState<ID | undefined>(start?.subjectId),
    [picked, setPicked] = useState<number[]>([]),
    [error, setError] = useState(false),
    [saving, startSaving] = useTransition();
  const blocked = planDays(data, ctx.today, stage.planPerDay),
    days = picked.filter((day) => !blocked[day]),
    full = t.common.weekdaysShort.filter((_, i) => blocked[i] === 'full');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !days.length) {
      setError(true);
      return;
    }
    const entry = makePlanEntry(data.profile.id, {
      title: title.trim(),
      subjectId,
      weekdays: days.sort((a, b) => a - b),
    });
    await addPlanEntry(entry, ctx.today, stage.planPerDay).then((saved) =>
      saved ? onClose() : toast(t.plan.taken),
    );
  };
  return (
    <Dialog title={t.plan.title} onClose={onClose} dismissable={false}>
      <PlanEntries />
      <form
        className={shared.stack}
        onSubmit={(e) =>
          startSaving(async () => {
            await attempt(submit(e));
          })
        }
      >
        <div className={shared.stack}>
          {t.template[stage.routine][0]!.steps.map((text) => (
            <button
              key={text}
              type="button"
              className={shared.chip}
              aria-pressed={title === text}
              onClick={() => setTitle(text)}
            >
              {text}
            </button>
          ))}
        </div>
        <label className={shared.field}>
          {t.plan.own}
          <input value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <fieldset>
          <legend>{t.plan.subject}</legend>
          <div className={shared.row}>
            {data.subjects
              .filter((x) => !x.archived)
              .map((x) => (
                <button
                  key={x.id}
                  type="button"
                  className={shared.chip}
                  aria-pressed={subjectId === x.id}
                  onClick={() => setSubject(subjectId === x.id ? undefined : x.id)}
                >
                  {x.name}
                </button>
              ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>{t.plan.days}</legend>
          <div className={s.days}>
            {t.common.weekdaysShort.map((short, i) => {
              const why = blocked[i];
              return (
                <button
                  key={short}
                  type="button"
                  className={shared.chip}
                  disabled={!!why}
                  aria-pressed={days.includes(i)}
                  aria-label={[t.settings.weekdays[i], why && t.plan[why]]
                    .filter(Boolean)
                    .join(', ')}
                  onClick={() =>
                    setPicked(days.includes(i) ? days.filter((d) => d !== i) : [...days, i])
                  }
                >
                  {short}
                </button>
              );
            })}
          </div>
          {full.length > 0 && (
            <p className={shared.help}>{t.plan.fullNote(full, stage.planPerDay)}</p>
          )}
        </fieldset>
        {error && (
          <p className={shared.error} role="alert">
            {t.plan.need}
          </p>
        )}
        <div className={shared.end}>
          <button type="submit" className={shared.primary} disabled={saving}>
            {t.plan.save}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
