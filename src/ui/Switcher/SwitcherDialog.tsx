import IconPlus from '@tabler/icons-react/icons/IconPlus';
import { useApp } from '../../app/context.ts';
import { useLevels, useProfiles } from '../../db/index.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import shared from '../shared.module.css';
import s from './SwitcherDialog.module.css';

export function SwitcherDialog({ onClose, onTour }: { onClose: () => void; onTour: () => void }) {
  const { data, switchTo } = useApp();
  const profiles = useProfiles() ?? [];
  const levels = useLevels();
  return (
    <Dialog title={t.switcher.title} onClose={onClose}>
      <ul className={s.cards}>
        {profiles.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              aria-current={p.id === data.profile.id ? 'true' : undefined}
              onClick={() => {
                switchTo(p.id);
                onClose();
              }}
            >
              <span className={s.emoji} aria-hidden="true">
                {p.emoji}
              </span>
              <b>{p.nickname}</b>
              <small>{t.header.level(levels?.[p.id] ?? 1)}</small>
              {p.id === data.profile.id && <small>{t.switcher.current}</small>}
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className={shared.btn}
        onClick={() => {
          onClose();
          onTour();
        }}
      >
        {t.tour.show}
      </button>
      <button
        type="button"
        className={shared.btn}
        onClick={() => {
          switchTo(null);
          onClose();
        }}
      >
        <IconPlus size={20} aria-hidden />
        {t.switcher.add}
      </button>
    </Dialog>
  );
}
