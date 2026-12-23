import { useApp } from '../../app/context.ts';
import { attempt } from '../../app/feedback.ts';
import { openSection } from '../../db/actions.ts';
import { fromDay } from '../../domain/dates.ts';
import type { FlatStep } from '../../domain/progress.ts';
import type { Goal } from '../../domain/types.ts';
import type { StepAccess } from '../../domain/unlock.ts';
import { t } from '../../i18n/index.ts';
import { expectedWhen } from '../Goals/expectedWhen.ts';
import shared from '../shared.module.css';
import s from './StepPanel.module.css';

/** Why a step is closed, and the way to open it anyway. */
export function ClosedStep({
  goal,
  flat: { section, step },
  look,
}: {
  goal: Goal;
  flat: FlatStep;
  look: Exclude<StepAccess, 'open'>;
}) {
  const { data, ctx } = useApp();
  const why = () => {
    if (look === 'notyet') return t.map.notyetText;
    if (goal.startsOn && goal.startsOn > ctx.today)
      return t.goals.lockedStart(t.common.date(fromDay(goal.startsOn)));
    if (goal.date) return t.goals.lockedDate;
    const week = expectedWhen(goal, ctx.today);
    return week ? t.expected.locked(week) : t.goals.lockedNoDate;
  };
  return (
    <>
      <h3 className={s.title}>
        <span data-marker>{step.hidden ? t.map.secret : step.title}</span>
      </h3>
      <p>{why()}</p>
      {look === 'notyet' && (
        <button
          type="button"
          className={shared.primary}
          onClick={() => void attempt(openSection(data.profile.id, goal.id, section.id))}
        >
          {t.map.openAnyway}
        </button>
      )}
    </>
  );
}
