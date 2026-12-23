import { useEffect, useState, type ReactNode } from 'react';
import { readPack, singleGoal } from '../../db/pack.ts';
import type { Pack } from '../../db/packSchema.ts';
import { FileError } from '../../db/schema.ts';
import { t } from '../../i18n/index.ts';
import shared from '../../ui/shared.module.css';
import { PackPreview } from '../../ui/Share/PackPreview.tsx';
import s from './PackScreen.module.css';

const PREFIX = '/pack/';
export const isPackPath = (path: string): boolean => path.startsWith(PREFIX);

/** The page a shared link opens: what it holds, and below it what can be done with that. */
export function PackScreen({
  path,
  replaces,
  children,
}: {
  path: string;
  /** True if what stands below the pack shows its content itself. */
  replaces?: (pack: Pack) => boolean;
  children: (pack: Pack) => ReactNode;
}) {
  const [read, setRead] = useState<{ path: string; pack?: Pack; error?: string } | null>(null);
  useEffect(() => {
    let live = true;
    const show = (result: { pack?: Pack; error?: string }) => {
      if (live) setRead({ path, ...result });
    };
    readPack(path.slice(PREFIX.length)).then(
      (pack) => show({ pack }),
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
  const several = current?.pack && !singleGoal(current.pack);
  return (
    <main className={`${shared.stack} ${s.page}`}>
      <h1>{several ? t.packView.title : t.pack.title}</h1>
      {!current && <p role="status">{t.pack.reading}</p>}
      {current?.error && (
        <p className={shared.error} role="alert">
          {current.error}
        </p>
      )}
      {current?.pack && (
        <>
          <p>{t.pack.from}</p>
          {!replaces?.(current.pack) && <PackPreview pack={current.pack} />}
          {children(current.pack)}
        </>
      )}
      <a className={shared.btn} href="#/">
        {several ? t.packView.back : t.pack.back}
      </a>
    </main>
  );
}
