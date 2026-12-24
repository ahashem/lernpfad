import IconCheck from '@tabler/icons-react/icons/IconCheck';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { foldDay, type Entry, type Fold } from '../../domain/week.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import s from './DayEntries.module.css';

function Line({ entry }: { entry: Entry }) {
  return (
    <li>
      {entry.done && (
        <>
          <IconCheck size={14} aria-hidden />
          <span className="sr-only">{t.week.done} </span>
        </>
      )}
      {entry.text}
    </li>
  );
}

/** A long routine as one button that opens its entries of that day. */
function Folded({ fold }: { fold: Fold }) {
  const [open, setOpen] = useState(false);
  const done = fold.entries.filter((e) => e.done).length;
  return (
    <li>
      <button type="button" className={s.fold} onClick={() => setOpen(true)}>
        <span>{fold.title}</span>{' '}
        <span className={s.count}>
          {done ? t.week.doneOf(done, fold.entries.length) : t.week.tasks(fold.entries.length)}
        </span>
      </button>
      {open &&
        // Outside the day, so that the narrow column's type does not reach into the dialog.
        createPortal(
          <Dialog title={fold.title} sheet onClose={() => setOpen(false)}>
            <ul className={s.all}>
              {fold.entries.map((e) => (
                <Line key={e.key} entry={e} />
              ))}
            </ul>
          </Dialog>,
          document.body,
        )}
    </li>
  );
}

/** What the plan holds for one day. `free` says so where there is nothing. */
export function DayEntries({ entries, free }: { entries: readonly Entry[]; free: boolean }) {
  if (!entries.length) return free ? <span className={s.free}>{t.week.free}</span> : null;
  return (
    <ul className={s.entries}>
      {foldDay(entries).map((e) =>
        'entries' in e ? <Folded key={e.key} fold={e} /> : <Line key={e.key} entry={e} />,
      )}
    </ul>
  );
}
