import { useLayoutEffect, useState, type CSSProperties } from 'react';
import { SWATCHES, type Level } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import tokens from '../../styles/tokens.css?raw';
import { Face } from '../../ui/Face/Face.tsx';
import { subjectVar } from '../../ui/Icon/SubjectIcon.tsx';
import { Stop } from '../../ui/PathMap/PathMap.tsx';
import s from './DevTokens.module.css';

const NAMES = [...new Set([...tokens.matchAll(/(--[a-z][\w-]*)\s*:/g)].map((m) => m[1]!))];
const LEVELS: readonly Level[] = [4, 3, 2, 1];
const base = {
  index: 3,
  title: 'Stop',
  look: 'open' as const,
  level: null,
  next: false,
  selected: false,
  secret: false,
  mock: false,
  done: 1,
  total: 4,
  ticked: false,
};
const STOPS = [
  base,
  { ...base, next: true },
  { ...base, level: 3 as Level, done: 4 },
  { ...base, selected: true },
  { ...base, look: 'notyet' as const },
  { ...base, look: 'locked' as const },
  { ...base, look: 'notyet' as const, secret: true },
  { ...base, mock: true },
];

/** Only in development: every token, stop state and face in both skins. */
export function DevTokens() {
  const [skin, setSkin] = useState<'wald' | 'heft'>('wald');
  useLayoutEffect(() => {
    document.documentElement.dataset.skin = skin;
  }, [skin]);
  return (
    <main className={s.page}>
      <h1>
        <button type="button" onClick={() => setSkin(skin === 'wald' ? 'heft' : 'wald')}>
          {skin}
        </button>
      </h1>
      <div className={s.stops}>
        {STOPS.map((x, i) => (
          <div key={i} style={subjectVar('blue')}>
            <Stop {...x} style={{ position: 'static', margin: 0 }} />
          </div>
        ))}
      </div>
      <div className={s.row}>
        {LEVELS.map((l) => (
          <figure key={l}>
            <Face level={l} />
            <figcaption>{t.level[l]}</figcaption>
          </figure>
        ))}
      </div>
      <div className={s.row}>
        {SWATCHES.map((c) => (
          <span key={c} className={s.swatch} style={subjectVar(c)}>
            {t.swatch[c]}
          </span>
        ))}
      </div>
      <dl className={s.tokens}>
        {NAMES.map((n) => (
          <div key={n}>
            <dt>{n}</dt>
            <dd style={{ '--v': `var(${n})` } as CSSProperties}>
              <i />
              {getComputedStyle(document.documentElement).getPropertyValue(n)}
            </dd>
          </div>
        ))}
      </dl>
    </main>
  );
}
