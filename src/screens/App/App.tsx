import { lazy, Suspense, useLayoutEffect, useState, type ComponentType } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { attempt, toast, useToast } from '../../app/feedback.ts';
import { useProfileData, useProfiles, useStoreKind } from '../../db/index.ts';
import type { ID } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Legal } from '../Legal/Legal.tsx';
import { Onboarding } from '../Onboarding/Onboarding.tsx';
import { Toast } from '../../ui/Toast/Toast.tsx';
import s from './App.module.css';
import { Crash } from './Crash.tsx';
import { go, recall, remember, removeStartPage, useHash } from '../../app/hooks.ts';
import { ProfileApp } from './ProfileApp.tsx';
import { isPackPath, PackScreen } from '../Share/PackScreen.tsx';
import { SHELF_PATH } from '../../config/paths.ts';
import { ShelfScreen } from '../Share/ShelfScreen.tsx';
import { shareOn } from '../../config/flags.ts';
import shared from '../../ui/shared.module.css';

const LEGAL: Record<string, 'imprint' | 'privacy'> = {
  '/impressum': 'imprint',
  '/datenschutz': 'privacy',
};
/** Not in the build: Vite writes DEV in as false there, which drops these pages and what they load. */
const DEV_PAGES: Record<string, ComponentType<{ onStart: (id: ID) => void }>> = import.meta.env.DEV
  ? {
      '/dev/tokens': lazy(() =>
        import('../DevTokens/DevTokens.tsx').then((m) => ({ default: m.DevTokens })),
      ),
      '/dev/start': lazy(() =>
        import('../DevStart/DevStart.tsx').then((m) => ({ default: m.DevStart })),
      ),
    }
  : {};

interface StartProps {
  path: string;
  /** No child is set up yet. */
  first: boolean;
  adding: boolean;
  setAdding: (on: boolean) => void;
  onCreated: (id: ID) => void;
  onRestored: (id: ID) => void;
}
/** Sets up a child. A family that follows a shared link sees first what it holds. */
function Start({ path, first, adding, setAdding, onCreated, onRestored }: StartProps) {
  const linked = shareOn() && isPackPath(path);
  if (linked && !adding)
    return (
      <PackScreen path={path}>
        {() => (
          <button type="button" className={shared.primary} onClick={() => setAdding(true)}>
            {t.pack.newChild}
          </button>
        )}
      </PackScreen>
    );
  if (shareOn() && path === SHELF_PATH && !adding) return <ShelfScreen />;
  // Setting up leads to the start page. The link stays open.
  const stay = () => {
    if (linked) go(path);
  };
  return (
    <Onboarding
      onCreated={(id) => {
        onCreated(id);
        stay();
      }}
      onRestored={(id) => {
        onRestored(id);
        stay();
      }}
      {...(first ? {} : { onCancel: () => setAdding(false) })}
    />
  );
}

/** The start page in index.html stays until the first real screen is there, so nothing flashes. */
function Loading() {
  useLayoutEffect(() => removeStartPage, []);
  return <p className={s.loading}>{t.app.loading}</p>;
}

function Screen() {
  const path = useHash(),
    kind = useStoreKind(),
    profiles = useProfiles();
  const [chosen, setChosen] = useState<ID | null>(() => recall('lp.activeProfile')),
    [adding, setAdding] = useState(false),
    [fresh, setFresh] = useState<ID | null>(null);
  const active = profiles?.find((p) => p.id === chosen)?.id ?? profiles?.[0]?.id ?? null;
  const data = useProfileData(active);
  const switchTo = (id: ID | null) => {
    go('/');
    setFresh(null);
    setAdding(id === null);
    if (id) {
      setChosen(id);
      // The next visit takes a remembered child as proof of saved data.
      if (kind !== 'memory') remember('lp.activeProfile', id);
    }
  };

  const DevPage = DEV_PAGES[path];
  if (DevPage)
    return (
      <Suspense fallback={null}>
        <DevPage onStart={switchTo} />
      </Suspense>
    );
  const legal = LEGAL[path];
  if (legal) return <Legal page={legal} />;
  if (!profiles) return <Loading />;
  if (adding || profiles.length === 0) {
    const created = (id: ID) => {
      switchTo(id);
      setFresh(id);
    };
    return (
      <Start
        path={path}
        first={profiles.length === 0}
        adding={adding}
        setAdding={setAdding}
        onCreated={created}
        onRestored={(id) => {
          switchTo(id);
          toast(t.restore.done);
        }}
      />
    );
  }
  if (!data) return <Loading />;
  return (
    <ProfileApp
      key={data.profile.id}
      data={data}
      path={path}
      fresh={fresh === data.profile.id}
      onFreshDone={() => setFresh(null)}
      switchTo={switchTo}
    />
  );
}

export function App() {
  const kind = useStoreKind();
  const {
    needRefresh: [update],
    updateServiceWorker,
  } = useRegisterSW();
  return (
    <>
      {kind === 'memory' && (
        <p className={s.bar} role="alert">
          {t.app.notSaved}
        </p>
      )}
      {update && (
        <p className={s.bar} role="status">
          {t.app.update}{' '}
          <button type="button" onClick={() => void attempt(updateServiceWorker(true))}>
            {t.app.updateNow}
          </button>
        </p>
      )}
      {kind === 'lost' ? <Crash text={t.app.lost} /> : <Screen />}
      <footer className={s.footer}>
        <a href="#/impressum">{t.legal.imprint}</a>
        <a href="#/datenschutz">{t.legal.privacy}</a>
      </footer>
      <Toast text={useToast()} />
    </>
  );
}
