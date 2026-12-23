import type { planDays } from '../../domain/today.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import s from './PlanDialog.module.css';

/** One button for each day of the week. A day without room cannot be chosen. */
export function DayButtons({
  days,
  blocked,
  onChange,
}: {
  days: readonly number[];
  blocked: ReturnType<typeof planDays>;
  onChange: (days: number[]) => void;
}) {
  return (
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
            aria-label={[t.settings.weekdays[i], why && t.plan[why]].filter(Boolean).join(', ')}
            onClick={() => onChange(days.includes(i) ? days.filter((d) => d !== i) : [...days, i])}
          >
            {short}
          </button>
        );
      })}
    </div>
  );
}
