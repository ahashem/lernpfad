import { t } from '../../i18n/index.ts';
import shared from '../../ui/shared.module.css';
import s from './Onboarding.module.css';
import { ProfilePicture } from '../../ui/ProfilePicture/ProfilePicture.tsx';

const EMOJI = [
  '🦊',
  '🐼',
  '🦁',
  '🐸',
  '🦉',
  '🐙',
  '🐢',
  '🦒',
  '🐝',
  '🐬',
  '🦖',
  '🐧',
  '🐨',
  '🦋',
  '🐯',
  '🐳',
  '🚀',
  '🌈',
  '⚽',
  '🧩',
  '🌻',
  '🍓',
  '⭐',
  '🎨',
];

export function EmojiPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (emoji: string) => void;
}) {
  return (
    <fieldset>
      <legend className={shared.field}>{t.start.emoji}</legend>
      <div className={s.emoji}>
        {EMOJI.map((e, i) => (
          <button
            key={e}
            type="button"
            aria-pressed={value === e}
            aria-label={`${t.start.emojiOption(i + 1)} ${e}`}
            onClick={() => onChange(e)}
          >
            <ProfilePicture emoji={e} />
          </button>
        ))}
      </div>
    </fieldset>
  );
}
