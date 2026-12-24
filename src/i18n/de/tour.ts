import { weekdayLong } from './format.ts';

type Voice = 'first' | 'reader' | 'teen';
interface Stop {
  /** The part of the page it points at, by its data-tour mark. A part that is not there is left out. */
  at: string;
  text: string;
}
/** "path" and "week" stand in the same place, and so do "tick" and "first". */
const stops: Record<Voice, readonly Stop[]> = {
  first: [
    { at: 'today', text: 'Hier steht, was du heute machst.' },
    { at: 'path', text: 'Das ist dein Weg. Jeder Punkt ist ein Schritt.' },
    { at: 'week', text: 'Das ist deine Woche. Für jeden Lerntag gibt es einen Stern.' },
    { at: 'level', text: 'Hier sammelst du Punkte und Abzeichen.' },
    { at: 'tick', text: 'Jetzt du! Mach die Aufgabe. Tippe danach hier.' },
    { at: 'first', text: 'Jetzt du! Was machst du heute? Trag es hier ein.' },
  ],
  reader: [
    { at: 'today', text: 'Hier steht jeden Tag, was dran ist. Mehr musst du nicht machen.' },
    { at: 'path', text: 'Das ist dein Weg zum Gipfel. Jeder Punkt ist ein Schritt.' },
    { at: 'week', text: 'Das ist deine Woche. Für jeden Lerntag gibt es einen Stern.' },
    { at: 'homework', text: 'Neue Hausaufgabe? Trag sie hier ein.' },
    {
      at: 'goals',
      text: 'Hier findest du alles, was ansteht: Tests, Hausaufgaben und Projekte.',
    },
    {
      at: 'level',
      text: 'Hier wächst dein Level. Tippe darauf, dann siehst du deine Pokale und Abzeichen.',
    },
    { at: 'tick', text: 'Jetzt du! Mach deine erste Aufgabe und tippe danach hier.' },
    {
      at: 'first',
      text: 'Jetzt du! Trag ein, was du heute machen willst. Eine kleine Sache reicht.',
    },
  ],
  teen: [
    { at: 'path', text: 'Dein Weg bis zum Ziel, Schritt für Schritt.' },
    { at: 'week', text: 'Deine Woche: was an welchem Tag ansteht.' },
    { at: 'homework', text: 'Hausaufgabe bekommen? Hier eintragen.' },
    { at: 'goals', text: 'Alle Tests, Hausaufgaben und Projekte auf einen Blick.' },
    { at: 'settings', text: 'Fächer, Aufgaben pro Tag und Aussehen änderst du hier.' },
    { at: 'tick', text: 'Das ist heute dran. Erledigt? Dann hier abhaken.' },
    { at: 'first', text: 'Trag hier ein, was als Nächstes ansteht.' },
  ],
};

/** One note at the first face, which comes only after a tick. */
const face: Record<Voice, string> = {
  first: 'Sag ehrlich, wie es war. Jedes Gesicht bringt gleich viele XP.',
  reader: 'Sag ehrlich, wie es war. Jedes Gesicht bringt gleich viele XP.',
  teen: 'Ehrlich hilft dir mehr. Jedes Gesicht bringt gleich viele XP.',
};
/** One note on the first finished day. It says where to look on the next day with something to do. */
const day: Record<Voice, (when: string) => string> = {
  first: (when) => `${when} steht hier deine nächste Aufgabe.`,
  reader: (when) =>
    `${when} steht unter „Heute“ deine nächste Aufgabe. Schau einfach wieder hier vorbei.`,
  teen: (when) => `${when} steht unter „Heute“ die nächste Aufgabe.`,
};

/** The tour of the app, and the two notes for what it cannot show. */
export const tour = {
  title: 'Rundgang',
  show: 'Rundgang zeigen',
  start: 'Rundgang starten',
  offer: 'Kurz zeigen, wo was ist?',
  no: 'Nein, danke',
  end: 'Rundgang beenden',
  go: 'Los geht’s',
  hello: (name: string) => `Hallo ${name}!`,
  stops,
  face,
  day: (voice: Voice, next: { date: Date; tomorrow: boolean } | undefined) =>
    next
      ? day[voice](next.tomorrow ? 'Morgen' : `Am ${weekdayLong(next.date)}`)
      : 'Neue Hausaufgabe? Trag sie bei „Hausaufgabe“ ein.',
  ok: 'Alles klar',
  close: 'Hinweise beenden',
};
