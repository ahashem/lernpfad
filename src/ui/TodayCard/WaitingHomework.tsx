import { useApp } from '../../app/context.ts';
import { attempt } from '../../app/feedback.ts';
import { startHomework } from '../../db/actions.ts';
import { fromDay } from '../../domain/dates.ts';
import type { Goal } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';

/** Nothing has to be done today, but homework for a later day is there. The child may begin early. */
export function WaitingHomework({ goal }: { goal: Goal }) {
  const { ctx } = useApp();
  return (
    <>
      <p>{t.today.waitingText(goal.title, t.common.date(fromDay(goal.date!)))}</p>
      <button
        type="button"
        className={shared.primary}
        onClick={() => void attempt(startHomework(goal, ctx.today))}
      >
        {t.today.startNow}
      </button>
    </>
  );
}
