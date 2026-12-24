interface Stop {
  /** The part of the page it points at, by its data-tour mark. A part that is not there is left out. */
  at: string;
  text: string;
}
/** "path" and "week" stand in the same place, and so do "tick" and "first". */
const stops: Record<'first' | 'reader' | 'teen', readonly Stop[]> = {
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

/** The tour of the app. */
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
};
