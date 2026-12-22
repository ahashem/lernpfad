import IconPlus from '@tabler/icons-react/icons/IconPlus';
import { useLiveQuery } from 'dexie-react-hooks';
import { useApp } from '../../app/context.ts';
import { read, useProfiles, useStoreVersion } from '../../db/index.ts';
import { loadProfile } from '../../db/store.ts';
import { levelInfo, xpOf } from '../../domain/xp.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import shared from '../shared.module.css';
import s from './SwitcherDialog.module.css';

export default function SwitcherDialog({ onClose }: { onClose: () => void }) {
  const { data, switchTo } = useApp();
  const profiles = useProfiles() ?? [],
    version = useStoreVersion();
  const levels = useLiveQuery(
    () =>
      read(async (tx) => {
        const out: Record<string, number> = {};
        for (const p of await tx.all('profiles')) {
          const d = await loadProfile(tx, p.id);
          if (d) out[p.id] = levelInfo(xpOf(d)).level;
        }
        return out;
      }),
    [version],
  );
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
