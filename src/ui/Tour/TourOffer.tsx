import { useApp } from '../../app/context.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import s from './Tour.module.css';

/** A teenager is asked first. The tour never starts by itself. */
export function TourOffer({ onStart, onDone }: { onStart: () => void; onDone: () => void }) {
  const { neutral } = useApp();
  if (!neutral) return null;
  return (
    <div className={s.offer} role="note">
      <p>{t.tour.offer}</p>
      <div className={shared.row}>
        <button
          type="button"
          className={shared.primary}
          onClick={() => {
            onDone();
            onStart();
          }}
        >
          {t.tour.start}
        </button>
        <button type="button" className={`${shared.ghost} ${s.no}`} onClick={onDone}>
          {t.tour.no}
        </button>
      </div>
    </div>
  );
}
