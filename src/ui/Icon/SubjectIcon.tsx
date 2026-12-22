import type { CSSProperties } from 'react';
import type { SwatchId } from '../../domain/types.ts';
import shared from '../shared.module.css';
import { SUBJECT_ICONS } from './subjectIcons.ts';

/** Every subject block sets --subject; components use only that variable. */
export const subjectVar = (color: SwatchId | undefined): CSSProperties =>
  ({ '--subject': color ? `var(--s-${color})` : 'var(--c-ink)' }) as CSSProperties;

export function SubjectGlyph({
  icon,
  size = 18,
  className,
}: {
  icon: string;
  size?: number;
  className?: string | undefined;
}) {
  const I = SUBJECT_ICONS[icon] ?? SUBJECT_ICONS['book-2']!;
  return <I size={size} className={className} aria-hidden />;
}
export function SubjectIcon({ icon }: { icon: string }) {
  return (
    <span className={shared.badge}>
      <SubjectGlyph icon={icon} />
    </span>
  );
}
