import { useState } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt, toast } from '../../app/feedback.ts';
import { convertLegacy, importLegacy } from '../../db/legacy.ts';
import { readLegacy, type LegacyFile } from '../../db/legacyFile.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import shared from '../shared.module.css';
import { FilePick } from './FilePick.tsx';

export function ImportLegacyDialog({ onClose }: { onClose: () => void }) {
  const { data, ctx } = useApp();
  const [file, setFile] = useState<LegacyFile | null>(null);
  const result = file && convertLegacy(file, data, ctx),
    added = (key: 'goals' | 'ticks' | 'ratings' | 'learnDays') =>
      result ? result.data[key].length - data[key].length : 0;
  const known = new Set(data.goals.map((g) => g.id)),
    twice = !!result?.data.goals.slice(data.goals.length).some((g) => known.has(g.id));
  const apply = async () => {
    if (!(await attempt(importLegacy(file!, data.profile.id, ctx)))) return;
    toast(t.importOld.done);
    onClose();
  };
  return (
    <Dialog title={t.importOld.title} onClose={onClose}>
      <FilePick read={readLegacy} onRead={setFile} />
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
          {twice && (
            <p className={shared.error} role="alert">
              {t.importOld.twice}
            </p>
          )}
          <div className={shared.end}>
            <button
              type="button"
              className={shared.primary}
              disabled={twice}
              onClick={() => void attempt(apply())}
            >
              {t.importOld.confirm}
            </button>
          </div>
        </>
      )}
    </Dialog>
  );
}
