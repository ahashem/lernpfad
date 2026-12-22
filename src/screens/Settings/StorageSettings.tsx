import { useEffect, useState } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt, toast } from '../../app/feedback.ts';
import { fileSafe, saveFile } from '../../app/hooks.ts';
import { updateProfile } from '../../db/profiles.ts';
import { exportBackup } from '../../db/backup.ts';
import { isPersisted, persist, useProfiles, useStoreKind } from '../../db/index.ts';
import { backupDue } from '../../domain/backupDue.ts';
import { toDay } from '../../domain/dates.ts';
import type { Profile } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { ImportLegacyDialog } from '../../ui/Files/ImportLegacyDialog.tsx';
import { ImportPathDialog } from '../../ui/Files/ImportPathDialog.tsx';
import { RestoreDialog } from '../../ui/Files/RestoreDialog.tsx';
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
  const backup = async (list: readonly Profile[], name: string) => {
    const now = new Date(),
      file = await exportBackup(list.map((p) => p.id));
    if (!(await saveFile(`lernpfad-${fileSafe(name)}-${toDay(now)}.json`, file))) return;
    for (const p of list) await updateProfile(p.id, { lastBackupAt: now.getTime() });
  };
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
      {backupDue(data, ctx.today) && (
        <p>
          <b>{t.settings.backupDue}</b>
        </p>
      )}
      <div className={shared.row}>
        <button
          type="button"
          className={shared.primary}
          onClick={() => void attempt(backup([profile], profile.nickname))}
        >
          {t.settings.backup}
        </button>
        {profiles.length > 1 && (
          <button
            type="button"
            className={shared.btn}
            onClick={() => void attempt(backup(profiles, t.settings.allName))}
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
  const [open, setOpen] = useState<'path' | 'old' | null>(null);
  return (
    <>
      <p>{neutral ? t.settings.filesTextNeutral : t.settings.filesText}</p>
      <div className={shared.row}>
        <button type="button" className={shared.btn} onClick={() => setOpen('path')}>
          {t.settings.importPath}
        </button>
        <button type="button" className={shared.btn} onClick={() => setOpen('old')}>
          {t.settings.importOld}
        </button>
      </div>
      {open === 'path' && <ImportPathDialog onClose={() => setOpen(null)} />}
      {open === 'old' && <ImportLegacyDialog onClose={() => setOpen(null)} />}
    </>
  );
}
