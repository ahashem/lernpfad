import { useApp } from '../../app/context.ts';
import { attempt } from '../../app/feedback.ts';
import { updateProfile } from '../../db/profiles.ts';
import { WEEK_GOALS } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import shared from '../shared.module.css';

/** The child decides on how many days a week to learn. */
export function WeekGoalDialog({ onClose }: { onClose: () => void }) {
  const { profile } = useApp().data;
  return (
    <Dialog title={t.weekGoal.title} centered onClose={onClose}>
      <p>{t.weekGoal.ask}</p>
      <div className={shared.row}>
        {WEEK_GOALS.map((n) => (
          <button
            key={n}
            type="button"
            className={n === profile.weekGoal ? shared.primary : shared.btn}
            aria-pressed={n === profile.weekGoal}
            onClick={() => void attempt(updateProfile(profile.id, { weekGoal: n }).then(onClose))}
          >
            {t.weekGoal.days(n)}
          </button>
        ))}
      </div>
    </Dialog>
  );
}
