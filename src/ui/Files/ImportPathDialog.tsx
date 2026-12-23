import { useState } from 'react';
import { readPath } from '../../db/pathfile.ts';
import type { PathGoal } from '../../db/schema.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import shared from '../shared.module.css';
import { AdoptPath } from './AdoptPath.tsx';
import { FilePick } from './FilePick.tsx';

export function ImportPathDialog({ onClose }: { onClose: () => void }) {
  const [picked, setPicked] = useState<{ path: PathGoal; key: number } | null>(null);
  const path = picked?.path;
  const { grade: forGrade = 0 } = path ?? {};
  const steps = path?.sections.flatMap((x) => x.steps) ?? [];
  // A new key for each file: subject and date start over.
  const pick = (p: PathGoal) => setPicked((old) => ({ path: p, key: (old?.key ?? 0) + 1 }));
  return (
    <Dialog title={t.importPath.title} onClose={onClose}>
      <FilePick read={readPath} onRead={pick} />
      {path && (
        <>
          <div className={shared.panel}>
            <p>
              <b>{path.title}</b> ({t.goalType[path.type]})
              {path.subjectName ? `, ${path.subjectName}` : ''}
            </p>
            <p className={shared.help}>
              {forGrade ? `${t.importPath.forGrade(forGrade)}. ` : ''}
              {t.importPath.steps(
                steps.length,
                steps.reduce((a, x) => a + x.tasks.length, 0),
              )}
              {path.source ? `. ${t.goals.source(path.source)}` : ''}
            </p>
            <ol className={shared.numbered}>
              {steps.map((x, i) => (
                <li key={i}>{x.title}</li>
              ))}
            </ol>
          </div>
          <AdoptPath key={picked.key} path={path} confirm={t.importPath.confirm} onDone={onClose} />
        </>
      )}
    </Dialog>
  );
}
