import type { CSSProperties } from 'react';
import s from './WordArt.module.css';

const TILT = [-6, 4, -3, 5, -4, 3],
  SHIFT = [0, -0.04, 0.03, -0.02, 0.04, -0.03];

/** The motto. Letters are decoration; the heading carries the full text as its label. */
export function WordArt({ text }: { text: string }) {
  let i = 0;
  return (
    <h1 className={s.art} aria-label={text}>
      {text
        .trim()
        .split(/\s+/)
        .map((word, w, all) => {
          const m = w === all.length - 1 ? /^(.*?)(\d{1,2})$/.exec(word) : null;
          const letters = [...(m ? m[1]! : word)];
          return (
            <span key={w} className={s.word} aria-hidden="true">
              {letters.map((c, k) => {
                const n = i++;
                return (
                  <span
                    key={k}
                    className={s.letter}
                    style={
                      {
                        '--wa': `var(--c-wa-${(n % 6) + 1})`,
                        '--r': `${TILT[n % 6]}deg`,
                        '--y': `${SHIFT[n % 6]}em`,
                        '--i': n,
                      } as CSSProperties
                    }
                  >
                    {c}
                  </span>
                );
              })}
              {m && <span className={s.medal}>{m[2]}</span>}
            </span>
          );
        })}
    </h1>
  );
}
