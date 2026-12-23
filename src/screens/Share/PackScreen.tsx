import { useEffect, useState, type ReactNode } from 'react';
import { readPack, singleGoal } from '../../db/pack.ts';
import type { Pack } from '../../db/packSchema.ts';
import { FileError } from '../../db/schema.ts';
import { keepPack, keptPack } from '../../db/shelf.ts';
import { t } from '../../i18n/index.ts';
import shared from '../../ui/shared.module.css';
import { PackPreview } from '../../ui/Share/PackPreview.tsx';
import s from './PackScreen.module.css';
import { HomeScreenHint } from './HomeScreenHint.tsx';
import { SHELF_PATH } from '../../config/paths.ts';

const LINK = '/pack/';
const KEPT = `${SHELF_PATH}/`;
/** A shared link, or a pack that was kept from one. */
export const isPackPath = (path: string): boolean => path.startsWith(LINK) || path.startsWith(KEPT);

type Read = { pack?: Pack; error?: string; unsaved?: boolean };
async function open(path: string): Promise<Read> {
  if (path.startsWith(KEPT)) {
    const pack = await keptPack(path.slice(KEPT.length));
    return pack ? { pack } : { error: t.shelf.gone };
  }
  const pack = await readPack(path.slice(LINK.length));
  // The preview stays usable when the pack cannot be kept.
  return keepPack(pack).then(
    () => ({ pack }),
    () => ({ pack, unsaved: true }),
  );
}

function Held({
  path,
  pack,
  unsaved,
  replaces,
  children,
}: {
  path: string;
  pack: Pack;
  unsaved: boolean | undefined;
  replaces: ((pack: Pack) => boolean) | undefined;
  children: ReactNode;
}) {
  return (
    <>
      <p>{t.pack.from}</p>
      <HomeScreenHint path={path} />
      {unsaved && (
        <p className={shared.error} role="alert">
          {t.shelf.unsaved}
        </p>
      )}
      {!replaces?.(pack) && <PackPreview pack={pack} />}
      {children}
    </>
  );
}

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
  const [read, setRead] = useState<(Read & { path: string }) | null>(null);
  useEffect(() => {
    let live = true;
    const show = (result: Read) => {
      if (live) setRead({ path, ...result });
    };
    open(path).then(show, (e: unknown) => {
      const code = e instanceof FileError ? e.code : 'broken';
      const old = !('DecompressionStream' in window);
      show({ error: old ? t.pack.oldBrowser : t.pack.error[code] });
    });
    return () => {
      live = false;
    };
  }, [path]);
  const current = read?.path === path ? read : null;
  const several = current?.pack && !singleGoal(current.pack);
  const kept = path.startsWith(KEPT);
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
        <Held path={path} pack={current.pack} unsaved={current.unsaved} replaces={replaces}>
          {children(current.pack)}
        </Held>
      )}
      <a className={shared.btn} href={kept ? `#${SHELF_PATH}` : '#/'}>
        {kept ? t.shelf.back : several ? t.packView.back : t.pack.back}
      </a>
    </main>
  );
}
