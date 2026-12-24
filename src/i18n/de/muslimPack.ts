import type { StageId } from '../../domain/types.ts';

interface Thing {
  text: string;
  /** The text it is based on. Missing: our own judgement. */
  source?: string;
}

const hisn = (chapter: number) => `Hisn al-Muslim, Kapitel ${chapter}`;
const prayer = 'Abu Dawud 495';

const older: Thing[] = [
  ...['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].map((name) => ({
    text: `${name} beten`,
    source: prayer,
  })),
  { text: 'Quran lesen' },
  { text: 'Bittgebete am Morgen und am Abend sprechen', source: hisn(27) },
];

/** The Muslim daily routine pack: suggestions in our own words, one list per stage. */
export const muslimPack = {
  muslimPack: {
    title: 'Muslimischer Alltag',
    note: 'Vorschläge in unseren Worten. Passt sie an das an, was in eurer Familie gilt.',
    noteNeutral: 'Vorschläge in unseren Worten. Pass sie an das an, was in deiner Familie gilt.',
    forGrades: (from: number, to: number) => `Für Klasse ${from} bis ${to}.`,
    add: 'Als tägliche Routine übernehmen',
    added: 'Die Routine ist angelegt. Ihr könnt sie bei den Zielen ändern.',
    addedNeutral: 'Die Routine ist angelegt. Du kannst sie bei den Zielen ändern.',
    routines: {
      S1: [
        { text: 'Nach dem Aufwachen ein Bittgebet sprechen', source: hisn(1) },
        { text: 'Vor dem Essen Bismillah sagen', source: hisn(69) },
        { text: 'Nach dem Essen Alhamdulillah sagen', source: hisn(70) },
        { text: 'Vor dem Schlafen ein Bittgebet sprechen', source: hisn(28) },
        { text: 'Beim Gebet mitmachen, wenn du magst' },
      ],
      S2: [
        { text: 'Die Gebetswaschung Schritt für Schritt üben' },
        { text: 'Das Gebet Schritt für Schritt üben', source: prayer },
        {
          text: 'Eine kurze Sure kennenlernen',
          source: 'LehrplanPLUS Bayern, Islamischer Unterricht 3/4',
        },
        { text: 'Vor dem Schlafen ein Bittgebet sprechen', source: hisn(28) },
      ],
      S3: older,
      S4: older,
      S5: older,
    } satisfies Record<StageId, Thing[]>,
  },
};
