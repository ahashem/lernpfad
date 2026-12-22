import type { CSSProperties } from 'react';
import s from './WordArt.module.css';

const TILT = [-6, 4, -3, 5, -4, 3],
  SHIFT = [0, -0.04, 0.03, -0.02, 0.04, -0.03];

/**
 * The motto. Letters are decoration; the heading carries the full text as its label.
 * The big one repeats the heading, so it is decoration as a whole.
 */
export function WordArt({ text, big }: { text: string; big?: boolean }) {
  const Tag = big ? 'div' : 'h1';
  let i = 0;
  return (
    <Tag
      className={big ? `${s.art} ${s.big}` : s.art}
      aria-label={big ? undefined : text}
      aria-hidden={big}
    >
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
    </Tag>
  );
}
