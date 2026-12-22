import IconAward from '@tabler/icons-react/icons/IconAward';
import IconTrophy from '@tabler/icons-react/icons/IconTrophy';
import { useEffect } from 'react';
import type { CelebrationMode } from '../../config/stages.ts';
import { sizeOf, type Celebration, type CelebrationSize } from '../../domain/celebrate.ts';
import type { Subject } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import shared from '../shared.module.css';
import { confetti } from './confetti.ts';

const PIECES: Record<Exclude<CelebrationSize, 'toast'>, number> = {
  small: 80,
  medium: 400,
  large: 680,
};
export const CUP_COLORS = [
  'var(--c-bronze)',
  'var(--c-silver)',
  'var(--c-gold)',
  'var(--c-diamond)',
] as const;

/** Toast or dialog, and how much confetti, for this event in this stage. */
export function partyFor(
  c: Celebration,
  mode: CelebrationMode,
): { dialog: boolean; pieces: number } {
  const size = sizeOf(c);
  if (size === 'toast' || mode === 'toast' || (mode === 'reduced' && size === 'small'))
    return { dialog: false, pieces: 0 };
  return { dialog: true, pieces: mode === 'reduced' ? PIECES.small : PIECES[size] };
}

export function partyText(
  c: Celebration,
  subjects: readonly Subject[],
): { title: string; text: string } {
  const x = t.party.text;
  switch (c.kind) {
    case 'cup':
      return {
        title: t.party.cup(
          t.cup.names[c.cup - 1] ?? '',
          subjects.find((s) => s.id === c.subjectId)?.name ?? '',
        ),
        text: x.cup,
      };
    case 'goal-super':
    case 'goal-done':
      return { title: t.party[c.kind], text: x.goal };
    case 'mock':
      return { title: t.party.mock, text: x.mock };
    case 'section-done':
    case 'section-safe':
      return { title: t.party[c.kind], text: x.section };
    case 'week':
      return { title: t.party.week, text: x.week };
    case 'badge':
      return {
        title: t.party.badge(t.badge[c.badgeId]?.[0] ?? ''),
        text: t.badge[c.badgeId]?.[1] ?? '',
      };
    case 'opened':
      return { title: t.party.opened(c.count), text: '' };
  }
}

export function CelebrationDialog({
  event,
  pieces,
  subjects,
  onClose,
}: {
  event: Celebration;
  pieces: number;
  subjects: readonly Subject[];
  onClose: () => void;
}) {
  const { title, text } = partyText(event, subjects);
  useEffect(() => confetti(pieces), [pieces]);
  return (
    <Dialog title={title} centered onClose={onClose}>
      {event.kind === 'cup' ? (
        <IconTrophy size={110} color={CUP_COLORS[event.cup - 1]} aria-hidden />
      ) : (
        <IconAward size={110} color="var(--c-success)" aria-hidden />
      )}
      <p>{text}</p>
      <button type="button" className={shared.primary} onClick={onClose} autoFocus>
        {t.party.go}
      </button>
    </Dialog>
  );
}
