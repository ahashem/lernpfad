import { useState } from 'react';
import { useApp } from '../../app/context.ts';
import { saveLookBack } from '../../db/actions.ts';
import { latestResults, sectionAverage } from '../../domain/calibration.ts';
import { activeSections } from '../../domain/progress.ts';
import type { Goal, Level, Outcome } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import { Face } from '../Face/Face.tsx';
import { PlanOffer } from '../PlanOffer/PlanOffer.tsx';
import shared from '../shared.module.css';
import s from './LookBackDialog.module.css';

const OUTCOMES: readonly Outcome[] = [1, 2, 3];

/** After a test: how each section went, beside the child's own earlier average. */
export function LookBackDialog({ goal, onClose }: { goal: Goal; onClose: () => void }) {
  const { data, ctx, canEdit, run } = useApp();
  const [values, setValues] = useState(() => latestResults(data.results, goal.id));
  const [note, setNote] = useState(goal.resultNote ?? '');
  const before = latestResults(data.results, goal.id);
  const save = () => {
    const changed = new Map([...values].filter(([k, v]) => before.get(k) !== v));
    onClose();
    void run(saveLookBack(data.profile.id, ctx, goal.id, { outcomes: changed, note }));
  };
  return (
    <Dialog title={t.lookBack.title} onClose={onClose}>
      <p>{canEdit ? t.lookBack.ask : t.lookBack.child}</p>
      <ul className={shared.stack}>
        {activeSections(goal).map((x) => {
          const avg = sectionAverage(data.ratings, goal, x),
            face = avg === null ? null : (Math.round(avg) as Level),
            result = values.get(x.id);
          return (
            <li key={x.id} className={s.row}>
              <b>{x.title || goal.title}</b>
              <span className={s.own}>
                {face && <Face level={face} size={32} />}
                {face ? t.lookBack.own(t.level[face]) : t.lookBack.noOwn}
              </span>
              {canEdit ? (
                <span className={shared.row} role="radiogroup" aria-label={x.title || goal.title}>
                  {OUTCOMES.map((o) => (
                    <button
                      key={o}
                      type="button"
                      role="radio"
                      aria-checked={result === o}
                      className={shared.chip}
                      onClick={() => setValues(new Map(values).set(x.id, o))}
                    >
                      {t.outcome[o]}
                    </button>
                  ))}
                </span>
              ) : (
                result && <span>{t.lookBack.result(t.outcome[result])}</span>
              )}
            </li>
          );
        })}
      </ul>
      {canEdit ? (
        <>
          <label className={shared.field}>
            {t.lookBack.note}
            <input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} />
          </label>
          <div className={shared.end}>
            <button type="button" className={shared.primary} onClick={save}>
              {t.common.save}
            </button>
          </div>
        </>
      ) : (
        goal.resultNote && <p>{goal.resultNote}</p>
      )}
      <PlanOffer goalId={goal.id} />
    </Dialog>
  );
}
