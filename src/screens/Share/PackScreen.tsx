import { useEffect, useState, type ReactNode } from 'react';
import { readPack } from '../../db/pack.ts';
import { FileError, type PathGoal } from '../../db/schema.ts';
import { t } from '../../i18n/index.ts';
import shared from '../../ui/shared.module.css';
import { PackPreview } from '../../ui/Share/PackPreview.tsx';
import s from './PackScreen.module.css';

const PREFIX = '/pack/';
export const isPackPath = (path: string): boolean => path.startsWith(PREFIX);

/** The page a shared link opens: what it holds, and below it what can be done with that. */
export function PackScreen({
  path,
  children,
}: {
  path: string;
  children: (goal: PathGoal) => ReactNode;
}) {
  const [read, setRead] = useState<{ path: string; goal?: PathGoal; error?: string } | null>(null);
  useEffect(() => {
    let live = true;
    const show = (result: { goal?: PathGoal; error?: string }) => {
      if (live) setRead({ path, ...result });
    };
    readPack(path.slice(PREFIX.length)).then(
      (goal) => show({ goal }),
      (e: unknown) => {
        const code = e instanceof FileError ? e.code : 'broken';
        const old = !('DecompressionStream' in window);
        show({ error: old ? t.pack.oldBrowser : t.pack.error[code] });
      },
    );
    return () => {
      live = false;
    };
  }, [path]);
  const current = read?.path === path ? read : null;
  return (
    <main className={`${shared.stack} ${s.page}`}>
      <h1>{t.pack.title}</h1>
      {!current && <p role="status">{t.pack.reading}</p>}
      {current?.error && (
        <p className={shared.error} role="alert">
          {current.error}
        </p>
      )}
      {current?.goal && (
        <>
          <p>{t.pack.from}</p>
          <PackPreview goal={current.goal} />
          {children(current.goal)}
        </>
      )}
      <a className={shared.btn} href="#/">
        {t.pack.back}
      </a>
    </main>
  );
}
