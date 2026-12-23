import IconCheck from '@tabler/icons-react/icons/IconCheck';
import type { Entry } from '../../domain/week.ts';
import { t } from '../../i18n/index.ts';
import s from './DayEntries.module.css';

/** What the plan holds for one day. `free` says so where there is nothing. */
export function DayEntries({ entries, free }: { entries: readonly Entry[]; free: boolean }) {
  if (!entries.length) return free ? <span className={s.free}>{t.week.free}</span> : null;
  return (
    <ul className={s.entries}>
      {entries.map((e) => (
        <li key={e.key}>
          {e.done && (
            <>
              <IconCheck size={14} aria-hidden />
              <span className="sr-only">{t.week.done} </span>
            </>
          )}
          {e.text}
        </li>
      ))}
    </ul>
  );
}
