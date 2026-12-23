import { useState } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt } from '../../app/feedback.ts';
import { reviseText } from '../../config/templates.ts';
import { dismissOffer } from '../../db/goals.ts';
import { activeGoals, activeSections, activeTasks } from '../../domain/progress.ts';
import type { Goal, ID } from '../../domain/types.ts';
import { offerAfter } from '../../domain/week.ts';
import { t } from '../../i18n/index.ts';
import { PlanDialog, type PlanStart } from '../Plan/PlanDialog.tsx';
import shared from '../shared.module.css';
import s from './PlanOffer.module.css';

/** Revising the subject, and the first practice task of the test. */
function suggestions(goal: Goal, routine: 'habit' | 'routine'): string[] {
  const sections = activeSections(goal),
    step = (sections[1] ?? sections[0])?.steps[0],
    task = step && activeTasks(step)[0];
  return [reviseText(routine), ...(task ? [task.text] : [])];
}

function Offer({ goal }: { goal: Goal }) {
  const { stage, subject } = useApp();
  const [picked, setPicked] = useState<string>(),
    [start, setStart] = useState<PlanStart | null>(null);
  const of = subject(goal.subjectId);
  const open = (title: string) => setStart({ title, subjectId: of?.id });
  return (
    <section className={s.offer} aria-label={t.plan.keep}>
      <p className={shared.help}>{t.plan.written}</p>
      <h3>{t.plan.keep}</h3>
      <p>{t.plan.pick}</p>
      {suggestions(goal, stage.routine).map((text) => (
        <button
          key={text}
          type="button"
          className={shared.chip}
          aria-pressed={picked === text}
          onClick={() => setPicked(text)}
        >
          {[text, of?.name].filter(Boolean).join(' · ')}
        </button>
      ))}
      <button type="button" className={shared.chip} onClick={() => open('')}>
        {t.plan.other}
      </button>
      <button
        type="button"
        className={shared.primary}
        disabled={!picked}
        onClick={() => open(picked!.slice(0, 100))}
      >
        {t.plan.next}
      </button>
      <button
        type="button"
        className={shared.ghost}
        onClick={() => void attempt(dismissOffer(goal.id))}
      >
        {t.plan.notNow}
      </button>
      {start && <PlanDialog start={start} onClose={() => setStart(null)} />}
    </section>
  );
}

/** After a test, an offer to go on with a little every week. With `goalId` only for that test. */
export function PlanOffer({ goalId }: { goalId?: ID }) {
  const { data, ctx, stage, canEdit } = useApp();
  const goal = offerAfter(activeGoals(data), ctx.today);
  if (!goal || (goalId && goal.id !== goalId) || !(canEdit || stage.childPlans)) return null;
  return <Offer key={goal.id} goal={goal} />;
}
