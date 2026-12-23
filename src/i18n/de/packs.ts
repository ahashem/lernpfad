import type { Suggestions } from '../../domain/types.ts';

const retrieved = '2026-12-23';
/** One list that fits every textbook. */
const anyBook = (ordered: boolean, topics: string[]): Suggestions => ({
  retrieved,
  ordered,
  books: [{ textbook: null, topics }],
});
const perBook = (books: [textbook: string, topics: string[]][]): Suggestions => ({
  retrieved,
  ordered: false,
  books: books.map(([textbook, topics]) => ({ textbook, topics })),
});

/** Year packs for Gymnasium Klasse 5 in Berlin and Brandenburg, 2026/27, by subject key. */
export const PACKS: ReadonlyMap<string, Suggestions> = new Map([
  [
    'ma',
    anyBook(true, [
      'Große Zahlen, Runden, Größen und Diagramme',
      'Rechnen mit natürlichen Zahlen und Rechenregeln',
      'Geometrie: Lagebeziehungen, Figuren und Körper',
      'Flächeninhalt und Umfang',
      'Erste Schritte mit Brüchen',
    ]),
  ],
  [
    'nawi',
    anyBook(true, [
      'Unsere Sinne: wie wir wahrnehmen und wann sie uns täuschen',
      'Messen: Größen bestimmen und passende Messgeräte benutzen',
      'Stoffe: Eigenschaften erkennen und Stoffe ordnen',
      'Gemische trennen und Stoffe umwandeln',
      'Licht und Sonne: was die Sonne für die Erde bedeutet',
      'Sonnensystem und optische Geräte',
      'Pflanzen und Tiere in ihren Lebensräumen',
    ]),
  ],
  [
    'gewi',
    anyBook(true, [
      'Steinzeit: wie Menschen früher an Essen kamen',
      'Essen heute: Landwirtschaft, Überfluss und Hunger',
      'Wasser formt Landschaften: Küsten, Flüsse und Eis',
      'Leben am Nil: das alte Ägypten',
      'Wasser heute: Nutzung und Streit darum',
      'Städte früher und heute',
    ]),
  ],
  [
    'de',
    anyBook(false, [
      'Spannend erzählen: eine Geschichte schreiben',
      'Wortarten und Rechtschreibung (oft mit Diktat)',
      'Genau beschreiben, zum Beispiel ein Tier',
      'Märchen: untersuchen und weiterschreiben',
    ]),
  ],
  [
    'en',
    perBook([
      [
        'Access 1 (Cornelsen, ältere Ausgabe mit Plymouth)',
        [
          'Erste Schritte: sich vorstellen, Zahlen, Wochentage',
          'Die ersten Schultage: Klassenraum, Fächer; „to be“, Pronomen, Aufforderungen',
          'Zuhause und Familie',
          'Hobbys und AGs; Fragen im simple present, wie oft, „have to“',
          'Wochenende; simple past',
          'Ferien (Unit 5 im Buch)',
        ],
      ],
      [
        'Access Band 1 (Cornelsen, Ausgabe 2022)',
        [
          'Zuhause, Familie und neue Freunde; „to be“, „have“, „can“, Besitz mit ’s',
          'Die Schulwoche: Fächer, Regeln, Uhrzeit und Datum; simple present',
          'Freizeit und AGs; Fragen, wie oft',
          'In der Stadt: Orte, Wetter, Bilder beschreiben; present progressive',
        ],
      ],
      [
        'Green Line 1 (Klett, Ausgabe um 2019)',
        [
          'Sich vorstellen; Zuhause und Familie',
          'Hobbys, „can“; Schule und Sachen im Klassenraum, „have got“',
          'Tagesablauf und Uhrzeit; simple present',
          'Freizeit und den Weg in der Stadt finden; Fragen und Verneinung',
          'Einkaufen und Essen; present progressive',
        ],
      ],
      [
        'Camden Town 5 (Westermann, Ausgabe 2020)',
        [
          'Ankommen und Leute kennenlernen; „to be“',
          'Schule; „have got“, „can“',
          'Freizeit und Aufgaben zu Hause; simple present',
          'Freunde und Geburtstage; present progressive',
          'Haustiere und Tiere; „must“, „should“, „needn’t“',
          'Ferien in Großbritannien (freiwillig)',
        ],
      ],
    ]),
  ],
  [
    'la',
    perBook([
      [
        'Pontes Gesamtband (Klett, Ausgabe 2020)',
        [
          'Einstieg und Lektionen 1–2: Familie und Haus; Subjekt, Verb, Nominativ, Akkusativ, Plural, Vokativ',
          'Lektionen 3–5: Landgut, Schule, Forum; alle Personen, Fragen, Befehle, Neutrum, Adjektive',
          'Lektionen 6–8: Zirkus, Thermen, Amphitheater; Genitiv, Ablativ, AcI',
          'Lektionen 9–11: Theater, Kapitol, Troja; Dativ, Perfekt, Demonstrativpronomen',
        ],
      ],
      [
        'ROMA A (C.C. Buchner)',
        [
          'Lektionen 1–2: Alltag in Rom; erste Fälle und Präsens',
          'Lektionen 3–4: Fälle, Befehle; Religion, Genitiv, Ablativ',
          'Lektionen 5–7: Götter und Tempel; Adjektive, Neutrum; Beginn Pompeji',
          'Lektionen 8–9: Pompeji; dritte Deklination, Imperfekt, Perfekt, AcI',
        ],
      ],
      [
        'Adeamus',
        [
          'Lektionen 1–2: Subjekt und Verb, Wortarten, erste Fälle',
          'Lektionen 3–5: Nominativ bis Genitiv, Präsens, „sein“ und „können“',
          'Lektionen 6–7: Ablativ, Vokativ, Befehle, Präpositionen',
          'Lektionen 8–10: Adjektive, Relativpronomen',
        ],
      ],
      [
        'VIVA',
        [
          'Lektionen 1–5: Nominativ, Akkusativ, Ablativ; dritte Deklination; Befehle',
          'Lektionen 6–8: alle Personen, Genitiv, Dativ',
          'Lektionen 9–12: AcI, „is, ea, id“, Perfekt',
        ],
      ],
      [
        'Campus A (C.C. Buchner)',
        [
          'Lektionen 1–4: erste Fälle, Präsens, Befehle, Präpositionen',
          'Lektionen 5–8: Pronomen, Adjektive, dritte Deklination, Imperfekt, Perfekt',
          'Lektionen 9–12: weitere Perfektformen, Relativsätze, Futur',
        ],
      ],
    ]),
  ],
]);
