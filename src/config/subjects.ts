import { SWATCHES, type StageId, type SwatchId } from '../domain/types.ts';

/** Names are in i18n (t.subject), keyed by the same key. `core` ones are preselected. */
export interface SubjectPreset {
  key: string;
  color: SwatchId;
  icon: string;
}

export const SUBJECTS = [
  { key: 'de', color: 'red', icon: 'writing' },
  { key: 'ma', color: 'blue', icon: 'math-symbols' },
  { key: 'en', color: 'teal', icon: 'language' },
  { key: 'la', color: 'amber', icon: 'building-arch' },
  { key: 'fr', color: 'indigo', icon: 'messages' },
  { key: 'es', color: 'magenta', icon: 'speakerphone' },
  { key: 'su', color: 'emerald', icon: 'plant-2' },
  { key: 'nawi', color: 'green', icon: 'microscope' },
  { key: 'bio', color: 'leaf', icon: 'leaf' },
  { key: 'ch', color: 'violet', icon: 'flask' },
  { key: 'ph', color: 'cyan', icon: 'atom' },
  { key: 'gewi', color: 'orange', icon: 'map-2' },
  { key: 'ek', color: 'emerald', icon: 'world' },
  { key: 'ge', color: 'brown', icon: 'hourglass' },
  { key: 'po', color: 'slate', icon: 'scale' },
  { key: 'wi', color: 'olive', icon: 'coin' },
  { key: 'inf', color: 'slate', icon: 'device-laptop' },
  { key: 'ku', color: 'rose', icon: 'palette' },
  { key: 'mu', color: 'violet', icon: 'music' },
  { key: 'sp', color: 'orange', icon: 'run' },
  { key: 're', color: 'olive', icon: 'heart-handshake' },
  { key: 'et', color: 'indigo', icon: 'heart-handshake' },
  { key: 'phil', color: 'brown', icon: 'book-2' },
  { key: 'psy', color: 'magenta', icon: 'brain' },
] as const satisfies readonly SubjectPreset[];
export type SubjectKey = (typeof SUBJECTS)[number]['key'];

export const subjectPreset = (key: string): SubjectPreset | undefined =>
  SUBJECTS.find((s) => s.key === key);

const S12: SubjectKey[] = ['de', 'ma', 'su', 'en', 'mu', 'ku', 'sp', 're', 'et'];
const S3: SubjectKey[] = [
  'de',
  'ma',
  'en',
  'la',
  'fr',
  'nawi',
  'gewi',
  'bio',
  'ek',
  'ge',
  'mu',
  'ku',
  'sp',
  're',
  'et',
];
const S4: SubjectKey[] = [...S3, 'es', 'ph', 'ch', 'po', 'inf', 'wi'];
export const SUGGESTIONS: Record<StageId, { all: SubjectKey[]; core: SubjectKey[] }> = {
  S1: { all: S12, core: ['de', 'ma', 'su'] },
  S2: { all: S12, core: ['de', 'ma', 'su'] },
  S3: { all: S3, core: ['de', 'ma', 'en'] },
  S4: { all: S4, core: ['de', 'ma', 'en'] },
  S5: { all: [...S4, 'phil', 'psy'], core: ['de', 'ma', 'en'] },
};

/** The wanted swatch, or the next free one if another subject already has it. */
export function freeSwatch(wanted: SwatchId, taken: readonly SwatchId[]): SwatchId {
  const start = SWATCHES.indexOf(wanted);
  for (let i = 0; i < SWATCHES.length; i++) {
    const s = SWATCHES[(start + i) % SWATCHES.length]!;
    if (!taken.includes(s)) return s;
  }
  return wanted;
}
export const DEFAULT_ICON = 'book-2';
