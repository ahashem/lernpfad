import { useState } from 'react';
import { useApp } from '../../app/context.ts';
import { convertLegacy, importLegacy } from '../../db/legacy.ts';
import { readLegacy, type LegacyFile } from '../../db/legacyFile.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import shared from '../shared.module.css';
import { FilePick } from './FilePick.tsx';

export function ImportLegacyDialog({ onClose }: { onClose: () => void }) {
  const { data, ctx, toast } = useApp();
  const [file, setFile] = useState<LegacyFile | null>(null),
    [error, setError] = useState('');
  const result = file && convertLegacy(file, data, ctx),
    added = (key: 'goals' | 'ticks' | 'ratings' | 'learnDays') =>
      result ? result.data[key].length - data[key].length : 0;
  const apply = async () => {
    try {
      await importLegacy(file!, data.profile.id, ctx);
      toast(t.importOld.done);
      onClose();
    } catch {
      setError(t.importOld.twice);
    }
  };
  return (
    <Dialog title={t.importOld.title} onClose={onClose}>
      <FilePick
        read={readLegacy}
        onRead={(x) => {
          setFile(x);
          setError('');
        }}
      />
      {result && (
        <>
          <p>
            {t.importOld.summary(
              added('goals'),
              added('ticks'),
              added('ratings'),
              added('learnDays'),
            )}
          </p>
          <p>{t.importOld.xp(result.xp)}</p>
          {result.orphans > 0 && <p>{t.importOld.orphans(result.orphans)}</p>}
          <p>{t.importOld.into(data.profile.nickname)}</p>
          {error && (
            <p className={shared.error} role="alert">
              {error}
            </p>
          )}
          <div className={shared.end}>
            <button type="button" className={shared.primary} onClick={() => void apply()}>
              {t.importOld.confirm}
            </button>
          </div>
        </>
      )}
    </Dialog>
  );
}
