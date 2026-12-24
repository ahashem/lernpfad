import { useState, type FormEvent } from 'react';
import { useApp, useWords } from '../../app/context.ts';
import { attempt } from '../../app/feedback.ts';
import { newId } from '../../db/newId.ts';
import { addFreeDays, removeFreeDays, updateProfile } from '../../db/profiles.ts';
import { fromDay, isDay, isTypedDay } from '../../domain/dates.ts';
import { t } from '../../i18n/index.ts';
import shared from '../../ui/shared.module.css';

export function DaysSettings() {
  const { data, calendar, ctx } = useApp();
  const words = useWords(t.settings);
  const { profile, freeDays } = data,
    short = (d: string) => t.common.dateShort(fromDay(d));
  const [from, setFrom] = useState(ctx.today),
    [to, setTo] = useState(ctx.today),
    [error, setError] = useState('');
  const add = (e: FormEvent) => {
    e.preventDefault();
    const typed = isTypedDay(from) && isTypedDay(to);
    if (!typed || to < from) {
      setError(typed ? t.settings.badRange : t.goalError.date);
      return;
    }
    setError('');
    void attempt(addFreeDays({ id: newId(), profileId: profile.id, from, to }));
  };
  return (
    <>
      <label className={shared.field}>
        {t.start.region}
        <select
          value={profile.region ?? ''}
          onChange={(e) =>
            void attempt(updateProfile(profile.id, { region: e.target.value || null }))
          }
        >
          <option value="">{t.common.none}</option>
          {Object.entries(t.region).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <p className={shared.help}>
        {!profile.region
          ? words.noRegion
          : calendar.info
            ? t.settings.calendarFrom(
                calendar.info.schoolYear,
                calendar.info.source,
                isDay(calendar.info.retrieved) ? short(calendar.info.retrieved) : '',
              )
            : words.noCalendar}
      </p>
      <p>{words.pause}</p>
      <ul>
        {[...freeDays]
          .sort((a, b) => a.from.localeCompare(b.from))
          .map((f) => (
            <li key={f.id} className={shared.row}>
              <span>
                {short(f.from)}
                {f.to !== f.from && ` ${t.settings.holidayTo} ${short(f.to)}`}
              </span>
              <button
                type="button"
                className={shared.ghost}
                aria-label={`${short(f.from)}, ${t.common.remove}`}
                onClick={() => void attempt(removeFreeDays(f))}
              >
                {t.common.remove}
              </button>
            </li>
          ))}
      </ul>
      <form className={shared.row} onSubmit={add}>
        <label className={shared.field}>
          {t.settings.holidayFrom}
          <input
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              if (to < e.target.value) setTo(e.target.value);
            }}
          />
        </label>
        <label className={shared.field}>
          {t.settings.holidayTo}
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <button type="submit" className={shared.btn}>
          {t.settings.addFree}
        </button>
      </form>
      {error && (
        <p className={shared.error} role="alert">
          {error}
        </p>
      )}
    </>
  );
}
