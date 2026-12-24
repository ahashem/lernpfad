import { useState } from 'react';
import { useApp } from '../../app/context.ts';
import { addRating } from '../../db/actions.ts';
import { levelOf } from '../../domain/progress.ts';
import type { ID, Level } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import { Note } from '../Note/Note.tsx';
import { Face } from '../Face/Face.tsx';
import shared from '../shared.module.css';
import s from './StepPanel.module.css';

const LEVELS: readonly Level[] = [4, 3, 2, 1];

/** The four faces. The best one asks for a short proof first. */
export function Rating({
  goalId,
  stepId,
  onRated,
}: {
  goalId: ID;
  stepId: ID;
  onRated?: () => void;
}) {
  const { data, progress, stage, ctx, run } = useApp();
  const [asking, setAsking] = useState(false);
  const level = levelOf(progress, goalId, stepId);
  const rate = (to: Level, proof: boolean) => {
    setAsking(false);
    void run(
      addRating(data.profile.id, ctx, { goalId, stepId }, { level: to, proof }),
      level && to > level ? t.step.better(t.level[level], t.level[to]) : undefined,
    );
    onRated?.();
  };
  const pick = (to: Level) => {
    if (to === level) return onRated?.();
    if (to === 4) setAsking(true);
    else rate(to, false);
  };
  return (
    <>
      <section className={s.rating} aria-label={t.step.howSafe}>
        <h3>{t.step.howSafe}</h3>
        <Note part="face" text={t.tour.face[stage.tour]} />
        <div className={s.faces}>
          {LEVELS.map((l) => (
            <button key={l} type="button" aria-pressed={level === l} onClick={() => pick(l)}>
              <Face level={l} />
              <span>{t.level[l]}</span>
            </button>
          ))}
        </div>
      </section>
      {asking && (
        <Dialog title={t.step.superTitle} centered onClose={() => setAsking(false)}>
          <Face level={4} size={72} />
          <p>{t.step.superAsk}</p>
          <div className={shared.row}>
            <button type="button" className={shared.primary} onClick={() => rate(4, true)}>
              {t.step.superYes}
            </button>
            <button type="button" className={shared.btn} onClick={() => rate(3, false)}>
              {t.step.superNo}
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
