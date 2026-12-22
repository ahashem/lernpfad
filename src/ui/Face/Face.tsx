import type { Level } from '../../domain/types.ts';

const MOUTH: Record<Level, string> = {
  1: 'M15 34q9-8 18 0',
  2: 'M15 31h18',
  3: 'M14 28q10 9 20 0',
  4: 'M13 27q11 14 22 0z',
};

export function Face({ level, size = 48 }: { level: Level; size?: number | string }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill={`var(--c-rate-${level})`} />
      <circle cx="17" cy="19" r="3" fill="var(--c-face-ink)" />
      <circle cx="31" cy="19" r="3" fill="var(--c-face-ink)" />
      <path
        d={MOUTH[level]}
        stroke="var(--c-face-ink)"
        strokeWidth="3"
        fill={level === 4 ? 'var(--c-panel)' : 'none'}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
