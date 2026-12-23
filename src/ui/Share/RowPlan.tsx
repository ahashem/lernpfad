import { t } from '../../i18n/index.ts';
import { schoolWeek } from '../Goals/expectedWhen.ts';
import { DayButtons } from '../Plan/DayButtons.tsx';
import shared from '../shared.module.css';
import type { Choices } from './choices.ts';

/** When a test is expected, or the days of a routine. */
export function RowPlan({
  row: { goal, monday, plan, already },
  byHand,
  off,
  onPick,
}: {
  row: Choices[number];
  byHand: boolean;
  off: boolean;
  onPick: (days: number[]) => void;
}) {
  if (already) return null;
  if (goal.type !== 'routine')
    return monday ? <p className={shared.help}>{schoolWeek(monday)}</p> : null;
  if (!plan || off) return null;
  const { days, blocked } = plan;
  const names = days.map((day) => t.common.weekdaysShort[day]!);
  return (
    <fieldset>
      <legend className={shared.help}>
        {t.adopt.days(t.packView.perWeek(goal.perWeek!), names)}
      </legend>
      {!byHand && days.length > 0 && days.length < goal.perWeek! && (
        <p className={shared.help}>{t.adopt.short(days.length)}</p>
      )}
      <DayButtons days={days} blocked={blocked} onChange={onPick} />
    </fieldset>
  );
}
