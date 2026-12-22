import { useEffect, useState } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt, toast } from '../../app/feedback.ts';
import { saveBackup } from '../../app/saveBackup.ts';
import { isPersisted, persist, useProfiles, useStoreKind } from '../../db/index.ts';
import { backupDue } from '../../domain/backupDue.ts';
import { t } from '../../i18n/index.ts';
import { ImportPathDialog } from '../../ui/Files/ImportPathDialog.tsx';
import { RestoreDialog } from '../../ui/Files/RestoreDialog.tsx';
import { needsInstall } from '../../ui/Install/InstallCard.tsx';
import shared from '../../ui/shared.module.css';

export function StorageSettings() {
  const { data, ctx, switchTo } = useApp();
  const kind = useStoreKind(),
    profiles = useProfiles() ?? [];
  const [persisted, setPersisted] = useState<boolean | null>(null),
    [restore, setRestore] = useState(false);
  useEffect(() => {
    void attempt(isPersisted().then(setPersisted));
  }, []);
  const { profile } = data;
  return (
    <>
      <p role="status">
        <b>
          {kind === 'memory'
            ? t.settings.memory
            : persisted
              ? t.settings.persistent
              : t.settings.evictable}
        </b>
      </p>
      <p className={shared.help}>
        {t.settings.storageNote}{' '}
        {profile.lastBackupAt
          ? t.settings.lastBackup(t.common.dateShort(new Date(profile.lastBackupAt)))
          : t.settings.noBackup}
      </p>
      {backupDue(data, ctx.today, needsInstall()) && (
        <p>
          <b>{t.settings.backupDue}</b>
        </p>
      )}
      <div className={shared.row}>
        <button
          type="button"
          className={shared.primary}
          onClick={() => void attempt(saveBackup([profile], profile.nickname))}
        >
          {t.settings.backup}
        </button>
        {profiles.length > 1 && (
          <button
            type="button"
            className={shared.btn}
            onClick={() => void attempt(saveBackup(profiles, t.settings.allName))}
          >
            {t.settings.backupAll}
          </button>
        )}
        <button type="button" className={shared.btn} onClick={() => setRestore(true)}>
          {t.settings.restore}
        </button>
        {kind === 'indexeddb' && persisted === false && (
          <button
            type="button"
            className={shared.btn}
            onClick={() => void attempt(persist().then(setPersisted))}
          >
            {t.settings.askPersist}
          </button>
        )}
      </div>
      {restore && (
        <RestoreDialog
          onClose={() => setRestore(false)}
          onDone={(ids) => {
            setRestore(false);
            toast(t.restore.done);
            if (ids[0]) switchTo(ids[0]);
          }}
        />
      )}
    </>
  );
}

export function FileSettings() {
  const { neutral } = useApp();
  const [open, setOpen] = useState(false);
  return (
    <>
      <p>{neutral ? t.settings.filesTextNeutral : t.settings.filesText}</p>
      <div className={shared.row}>
        <button type="button" className={shared.btn} onClick={() => setOpen(true)}>
          {t.settings.importPath}
        </button>
      </div>
      {open && <ImportPathDialog onClose={() => setOpen(false)} />}
    </>
  );
}
