export interface Scale {
  id: string;
  values: readonly string[];
  best: string | null;
}

/** Used only for a goal's target and an optional result note. Never to compute or predict a grade. */
export const SCALES: readonly Scale[] = [
  { id: 'none', values: [], best: null },
  { id: 'de-1-6', values: ['1', '2', '3', '4', '5', '6'], best: '1' },
  { id: 'de-0-15', values: Array.from({ length: 16 }, (_, i) => String(15 - i)), best: '15' },
  { id: 'custom', values: [], best: null },
];
export const scaleById = (id: string): Scale => SCALES.find((s) => s.id === id) ?? SCALES[0]!;
