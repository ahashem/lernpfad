import { count } from './format.ts';

/** The page "Pakete" in the settings of one child. */
export const packsPage = {
  packsPage: {
    title: 'Pakete',
    open: 'Pakete ansehen',
    official: 'Themenvorschläge',
    officialFor: (school: string) =>
      `Passend zur Klassenstufe, für ${school} in Berlin und Brandenburg.`,
    none: (nickname: string) => `Für ${nickname} haben wir noch keine Themenvorschläge.`,
    unanswered:
      'Kein Gymnasium? Wählt die Schulart in den Einstellungen, damit nichts Falsches vorgeschlagen wird.',
    unansweredNeutral:
      'Kein Gymnasium? Wähle die Schulart in den Einstellungen, damit nichts Falsches vorgeschlagen wird.',
    pick: 'Themen für eine Klassenarbeit wählen',
    addSubject: 'Legt das Fach in den Einstellungen an, um die Themen zu nutzen.',
    addSubjectNeutral: 'Lege das Fach in den Einstellungen an, um die Themen zu nutzen.',
    saved: 'Gespeichert.',
    routines: 'Alltag',
    routinesFor: (nickname: string) =>
      `Kleine Routinen für ${nickname}. Vorschläge in unseren Worten: Nehmt, was zu eurer Familie passt.`,
    routinesForNeutral: () =>
      'Kleine Routinen für deinen Tag. Vorschläge in unseren Worten: Nimm, was zu dir passt.',
    tasks: (n: number, when: string) => `${count(n, 'Aufgabe', 'Aufgaben')}, ${when}`,
    everyDay: 'jeden Tag',
    fromTo: (first: string, last: string) => `${first} bis ${last}`,
    running: 'Läuft schon. Ändern geht bei den Zielen.',
    what: 'Was gehört dazu?',
    basedOn: (source: string) => `Beruht auf ${source}.`,
    take: (nickname: string) => `Für ${nickname} übernehmen`,
    takeNeutral: () => 'Für mich übernehmen',
    back: 'Zurück zu den Einstellungen',
  },
} as const;
