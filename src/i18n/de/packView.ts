import { count } from './format.ts';

/** What a pack holds, as the preview lists it. */
export const packView = {
  packView: {
    title: 'Geteiltes Paket',
    back: 'Zurück zur App',
    noSubject: 'Ohne Fach',
    tests: (n: number) => count(n, 'Test', 'Tests'),
    projects: (n: number) => count(n, 'Projekt', 'Projekte'),
    routines: (n: number) => count(n, 'Routine', 'Routinen'),
    topics: (n: number) => count(n, 'Thema', 'Themen'),
    books: 'Bücher',
    week: (n: number) => `Woche ${n}`,
    perWeek: (n: number) => `${n}-mal pro Woche`,
  },
} as const;
