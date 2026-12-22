import IconX from '@tabler/icons-react/icons/IconX';
import { useState } from 'react';
import { useApp } from '../../app/context.ts';
import { recall, remember } from '../../app/hooks.ts';
import { backupDue } from '../../domain/backupDue.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import shared from '../shared.module.css';
import { InstallCard, needsInstall } from './InstallCard.tsx';
import s from './InstallReminder.module.css';

/** One line that everyone sees, also without parent mode. Closing it hides it for the day. */
export function InstallReminder() {
  const { data, ctx } = useApp();
  const [closed, setClosed] = useState(() => recall('lp.installClosed')),
    [open, setOpen] = useState(false);
  if (!needsInstall() || closed === ctx.today) return null;
  const close = () => {
    remember('lp.installClosed', ctx.today);
    setClosed(ctx.today);
  };
  return (
    <aside className={s.bar} aria-label={t.install.title}>
      <p>{t.install.short}</p>
      <button type="button" className={shared.ghost} onClick={() => setOpen(true)}>
        {t.install.how}
      </button>
      <button type="button" className={shared.icon} aria-label={t.common.close} onClick={close}>
        <IconX size={20} aria-hidden />
      </button>
      {open && (
        <Dialog title={t.install.short} onClose={() => setOpen(false)}>
          <InstallCard />
          {backupDue(data, ctx.today, true) && (
            <p>
              <b>{t.settings.backupDue}</b>
            </p>
          )}
        </Dialog>
      )}
    </aside>
  );
}
