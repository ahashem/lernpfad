export const CUPS = [
  { id: 'bronze', steps: 3 },
  { id: 'silver', steps: 8 },
  { id: 'gold', steps: 15 },
  { id: 'diamond', steps: 25 },
] as const;
export type CupId = (typeof CUPS)[number]['id'];

export const BADGES = [
  'first-rating',
  'all-rated',
  'improved',
  'leap',
  'section-safe',
  'goal-super',
  'week-goal',
  'early-start',
  'ticks-10',
  'ticks-50',
  'ticks-100',
  'mock-1',
  'mock-2',
  'calibrated',
  'three-subjects',
  'routine-3',
  'routine-30',
  'routine-run-7',
] as const;
export type BadgeId = (typeof BADGES)[number];
