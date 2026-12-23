/** A first half year of Klasse 5, as a family would share it. Topics are titles the app ships. */
const task = (text: string, minutes?: number, book?: string) => ({
  text,
  ...(book ? { book } : {}),
  ...(minutes ? { minutes } : {}),
});
const step = (title: string, tasks: ReturnType<typeof task>[], more = {}) => ({
  title,
  ...more,
  tasks: tasks.length ? tasks : [task(title)],
});

/** A class test in the words of one topic, the way a parent would fill it in. */
const exam = (
  title: string,
  week: number,
  { topic, parts, book }: { topic: string; parts: string[]; book?: string | undefined },
) => ({
  type: 'exam',
  title,
  week,
  sections: [
    {
      title: 'Verstehen',
      steps: [
        step(`Thema: ${topic}`, [
          task('Hefteinträge zum Thema durchlesen', 10),
          task('Drei Fragen aufschreiben, die noch offen sind', 5),
        ]),
        ...parts.map((p) =>
          step(`${p} erklären`, [task(`${p}: in eigenen Worten jemandem erklären`, 5)]),
        ),
      ],
    },
    {
      title: 'Üben',
      steps: [
        ...parts.map((p) =>
          step(`${p} üben`, [
            task(`Aufgaben zu „${p}“ noch einmal rechnen oder schreiben`, 15, book),
            task('Fehler verbessern', 5),
          ]),
        ),
        step('Probearbeit mit Uhr üben', [task('Eine alte Übung ohne Hilfe lösen', 45)], {
          kind: 'mock',
        }),
      ],
    },
    {
      title: 'Endspurt',
      steps: [
        step(
          'Am Vortag kurz wiederholen',
          [task('Eigene Merkzettel lesen', 10), task('Tasche packen')],
          { kind: 'review' },
        ),
      ],
    },
  ],
});
/** A planned vocabulary test with steps of its own. */
const vocab = (n: number, week: number, what: string) => ({
  type: 'vocab',
  title: `Vokabeltest ${n}`,
  week,
  sections: [
    {
      title: 'Lernen',
      steps: [
        step(`Neue Wörter: ${what}`, [
          task('Alle Vokabeln laut lesen', 5),
          task('Deutsch abdecken und die Fremdsprache sagen', 10),
        ]),
        step('Schwierige Wörter extra üben', [task('Schwierige Wörter dreimal schreiben', 10)]),
      ],
    },
    {
      title: 'Endspurt',
      steps: [
        step('Abfragen lassen', [task('Probe-Test mit einer zweiten Person', 10)], {
          kind: 'review',
        }),
      ],
    },
  ],
});
/** One without steps gets the app's general ones. */
const plain = (type: string, title: string, week: number) => ({ type, title, week });
/** A small thing for the week plan: every text in it is its title, as the app writes it. */
const small = (title: string, perWeek?: number, minutes?: number) => ({
  type: 'routine',
  title,
  repeat: 'daily',
  ...(perWeek ? { perWeek } : {}), // missing: every day
  sections: [{ title, steps: [{ title, tasks: [task(title, minutes)] }] }],
});

const en = 'Access Band 1 (Cornelsen, Ausgabe 2022)',
  la = 'ROMA A (C.C. Buchner)';
export const halfYear = {
  format: 'tagesetappe-pack',
  version: 1,
  title: 'Klasse 5 Gymnasium, erstes Halbjahr',
  grade: 5,
  subjects: [
    {
      key: 'de',
      name: 'Deutsch',
      goals: [
        exam('Klassenarbeit 1: Spannend erzählen', 6, {
          topic: 'Spannend erzählen: eine Geschichte schreiben',
          parts: ['Spannend erzählen', 'Eine Geschichte schreiben'],
        }),
        exam('Klassenarbeit 2: Genau beschreiben', 15, {
          topic: 'Genau beschreiben, zum Beispiel ein Tier',
          parts: ['Genau beschreiben', 'Ein Tier beschreiben'],
        }),
        small('15 Minuten lesen', 2, 15),
      ],
    },
    {
      key: 'ma',
      name: 'Mathe',
      goals: [
        exam('Klassenarbeit 1: Große Zahlen', 5, {
          topic: 'Große Zahlen, Runden, Größen und Diagramme',
          parts: ['Große Zahlen', 'Runden', 'Größen', 'Diagramme'],
          book: 'Mathebuch',
        }),
        exam('Klassenarbeit 2: Rechnen mit natürlichen Zahlen', 13, {
          topic: 'Rechnen mit natürlichen Zahlen und Rechenregeln',
          parts: ['Rechnen mit natürlichen Zahlen', 'Rechenregeln'],
          book: 'Mathebuch',
        }),
        small('5 Minuten Kopfrechnen', 3, 5),
      ],
    },
    {
      key: 'en',
      name: 'Englisch',
      books: [{ title: en, kind: '' }],
      goals: [
        exam('Klassenarbeit 1: Zuhause, Familie und neue Freunde', 8, {
          topic: 'Zuhause, Familie und neue Freunde; „to be“, „have“, „can“, Besitz mit ’s',
          parts: ['„to be“', '„have“ und „can“', 'Besitz mit ’s'],
          book: en,
        }),
        exam('Klassenarbeit 2: Die Schulwoche', 17, {
          topic: 'Die Schulwoche: Fächer, Regeln, Uhrzeit und Datum; simple present',
          parts: ['Uhrzeit und Datum', 'simple present'],
          book: en,
        }),
        ...Array.from({ length: 8 }, (_, i) =>
          vocab(i + 1, 2 + 2 * i, i < 4 ? 'Zuhause, Familie und neue Freunde' : 'Die Schulwoche'),
        ),
        small('10 Minuten Vokabeln', 4, 10),
      ],
    },
    {
      key: 'la',
      name: 'Latein',
      books: [{ title: la, kind: '' }],
      goals: [
        exam('Klassenarbeit 1: Lektionen 1–2', 9, {
          topic: 'Lektionen 1–2: Alltag in Rom; erste Fälle und Präsens',
          parts: ['Erste Fälle', 'Präsens'],
          book: la,
        }),
        exam('Klassenarbeit 2: Lektionen 3–4', 18, {
          topic: 'Lektionen 3–4: Fälle, Befehle; Religion, Genitiv, Ablativ',
          parts: ['Befehle', 'Genitiv', 'Ablativ'],
          book: la,
        }),
        ...Array.from({ length: 8 }, (_, i) => plain('vocab', `Vokabeltest ${i + 1}`, 3 + 2 * i)),
      ],
    },
    {
      key: 'nawi',
      name: 'Naturwissenschaften',
      goals: [plain('test', 'Test: Unsere Sinne', 7), plain('test', 'Test: Messen', 16)],
    },
    {
      key: 'gewi',
      name: 'Gesellschaftswissenschaften',
      goals: [plain('test', 'Test: Steinzeit', 11)],
    },
    {
      goals: [
        {
          type: 'routine',
          title: 'Wochenrückblick',
          repeat: 'weekly',
          sections: [
            {
              title: 'Wochenrückblick',
              steps: [
                { title: 'Was war schwer?', tasks: [task('Was war schwer?', 5)] },
                { title: 'Was kommt nächste Woche?', tasks: [task('Was kommt nächste Woche?', 5)] },
              ],
            },
          ],
        },
        small('Ranzen packen'),
      ],
    },
  ],
};
