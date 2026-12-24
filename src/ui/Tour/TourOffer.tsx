import { useApp } from '../../app/context.ts';
import { attempt } from '../../app/feedback.ts';
import { endIntro } from '../../db/profiles.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import s from './Tour.module.css';

/** For teenagers right away, and for a child whose tour was not started at the handover. It never starts by itself. */
export function TourOffer({ onStart }: { onStart: () => void }) {
  const { data, parent } = useApp();
  const { id, intro } = data.profile;
  if (parent || !intro?.includes('tour')) return null;
  return (
    <div className={s.offer} role="note">
      <p>{t.tour.offer}</p>
      <div className={shared.row}>
        <button type="button" className={shared.primary} onClick={onStart}>
          {t.tour.start}
        </button>
        <button
          type="button"
          className={`${shared.ghost} ${s.no}`}
          onClick={() => void attempt(endIntro(id, 'tour'))}
        >
          {t.tour.no}
        </button>
      </div>
    </div>
  );
}
