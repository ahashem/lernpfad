import IconX from '@tabler/icons-react/icons/IconX';
import { useApp } from '../../app/context.ts';
import { attempt } from '../../app/feedback.ts';
import { endIntro } from '../../db/profiles.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import { ReadAloud } from '../StepPanel/ReadAloud.tsx';
import s from './Note.module.css';

/** A note of the introduction, shown once. Closing it ends the whole introduction. */
export function Note({ part, text }: { part: 'face' | 'day'; text: string }) {
  const { data, stage } = useApp();
  const { id, intro } = data.profile;
  if (!intro?.includes(part)) return null;
  return (
    <div className={s.note} role="note" data-part={part}>
      <p>{text}</p>
      <button
        type="button"
        className={s.close}
        aria-label={t.tour.close}
        onClick={() => void attempt(endIntro(id))}
      >
        <IconX aria-hidden />
      </button>
      <div className={s.actions}>
        {/* The faces themselves answer the other note. */}
        {part === 'day' && (
          <button
            type="button"
            className={shared.primary}
            onClick={() => void attempt(endIntro(id, part))}
          >
            {t.tour.ok}
          </button>
        )}
        {stage.readAloud && <ReadAloud text={text} />}
      </div>
    </div>
  );
}
