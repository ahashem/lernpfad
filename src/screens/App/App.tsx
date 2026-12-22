import { lazy, Suspense, useCallback, useRef, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useProfileData, useProfiles, useStoreKind } from '../../db/index.ts';
import type { ID } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Legal } from '../Legal/Legal.tsx';
import { Onboarding } from '../Onboarding/Onboarding.tsx';
import { Toast } from '../../ui/Toast/Toast.tsx';
import s from './App.module.css';
import { go, recall, remember, useHash } from '../../app/hooks.ts';
import { ProfileApp } from './ProfileApp.tsx';

const TOAST_MS = 1800;
const LEGAL: Record<string, 'imprint' | 'privacy'> = {
  '/impressum': 'imprint',
  '/datenschutz': 'privacy',
};
const DevTokens = import.meta.env.DEV
  ? lazy(() => import('../DevTokens/DevTokens.tsx').then((m) => ({ default: m.DevTokens })))
  : null;

function Screen({ toast }: { toast: (text: string) => void }) {
  const path = useHash(),
    profiles = useProfiles();
  const [chosen, setChosen] = useState<ID | null>(() => recall('lp.activeProfile')),
    [adding, setAdding] = useState(false),
    [fresh, setFresh] = useState<ID | null>(null);
  const active = profiles?.find((p) => p.id === chosen)?.id ?? profiles?.[0]?.id ?? null;
  const data = useProfileData(active);
  const switchTo = useCallback((id: ID | null) => {
    go('/');
    setFresh(null);
    setAdding(id === null);
    if (id) {
      setChosen(id);
      remember('lp.activeProfile', id);
    }
  }, []);

  if (DevTokens && path === '/dev/tokens')
    return (
      <Suspense fallback={null}>
        <DevTokens />
      </Suspense>
    );
  const legal = LEGAL[path];
  if (legal) return <Legal page={legal} />;
  if (!profiles) return <p className={s.loading}>{t.app.loading}</p>;
  if (adding || profiles.length === 0) {
    return (
      <Onboarding
        onCreated={(id) => {
          switchTo(id);
          setFresh(id);
        }}
        onRestored={(id) => {
          switchTo(id);
          toast(t.restore.done);
        }}
        {...(profiles.length ? { onCancel: () => setAdding(false) } : {})}
      />
    );
  }
  if (!data) return <p className={s.loading}>{t.app.loading}</p>;
  return (
    <ProfileApp
      key={data.profile.id}
      data={data}
      path={path}
      fresh={fresh === data.profile.id}
      onFreshDone={() => setFresh(null)}
      toast={toast}
      switchTo={switchTo}
    />
  );
}

export function App() {
  const kind = useStoreKind();
  const [text, setText] = useState(''),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const {
    needRefresh: [update],
    updateServiceWorker,
  } = useRegisterSW();
  const toast = useCallback((x: string) => {
    clearTimeout(timer.current);
    setText(x);
    timer.current = setTimeout(() => setText(''), TOAST_MS);
  }, []);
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
          <button type="button" onClick={() => void updateServiceWorker(true)}>
            {t.app.updateNow}
          </button>
        </p>
      )}
      <Screen toast={toast} />
      <footer className={s.footer}>
        <a href="#/impressum">{t.legal.imprint}</a>
        <a href="#/datenschutz">{t.legal.privacy}</a>
      </footer>
      <Toast text={text} />
    </>
  );
}
