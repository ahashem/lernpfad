import type { CSSProperties } from 'react';
import shared from '../shared.module.css';

/** A progress bar. Without a label it only repeats a number that stands next to it. */
export function Bar({ done, total, label }: { done: number; total: number; label?: string }) {
  return (
    <span
      className={shared.bar}
      {...(label
        ? {
            role: 'progressbar',
            'aria-label': label,
            'aria-valuemin': 0,
            'aria-valuemax': total,
            'aria-valuenow': done,
          }
        : { 'aria-hidden': true })}
    >
      <span style={{ '--part': total ? done / total : 0 } as CSSProperties} />
    </span>
  );
}
