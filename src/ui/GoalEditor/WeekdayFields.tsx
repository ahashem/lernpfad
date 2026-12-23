import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';

/** The days of a daily routine. None picked means every day. */
export function WeekdayFields({
  days,
  onChange,
}: {
  days: readonly number[];
  onChange: (days: number[]) => void;
}) {
  return (
    <fieldset>
      <legend>{t.editor.weekdays}</legend>
      <div className={shared.row}>
        {t.common.weekdaysShort.map((short, i) => (
          <label key={short} className={shared.check}>
            <input
              type="checkbox"
              aria-label={t.settings.weekdays[i]}
              checked={days.includes(i)}
              onChange={(e) =>
                onChange(
                  e.target.checked
                    ? [...days, i].sort((a, b) => a - b)
                    : days.filter((d) => d !== i),
                )
              }
            />
            {short}
          </label>
        ))}
      </div>
      <p className={shared.help}>{t.editor.weekdaysHelp}</p>
    </fieldset>
  );
}
