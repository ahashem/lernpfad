import s from './ProfilePicture.module.css';

// Outermost first: red, orange, yellow, green, light blue, dark blue, violet.
const RADII = [16, 14, 12, 10, 8, 6, 4];

const arch = (r: number) => `M${18 - r} 21v-3a${r} ${r} 0 0 1 ${2 * r} 0v3`;

/** A child's picture. The rainbow is drawn here, because no device's emoji promises seven colours. */
export function ProfilePicture({ emoji }: { emoji: string }) {
  if (emoji !== '🌈') return emoji;
  return (
    <svg className={s.rainbow} viewBox="0 0 36 22" aria-hidden="true">
      <path className={s.back} d={arch(10)} />
      {RADII.map((r) => (
        <path key={r} d={arch(r)} />
      ))}
    </svg>
  );
}
