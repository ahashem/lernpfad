/**
 * How titles are usually worded, so that a pack link can leave that part out. Frozen for link
 * version 3, and by position: each list belongs to one type of goal.
 */
export const linkTitles = {
  /** "Klassenarbeit 2: Brüche" begins with one of the words of its type. */
  words: {
    exam: ['Klassenarbeit', 'Klausur', 'Lernkontrolle'],
    vocab: ['Vokabeltest'],
    test: ['Test'],
    project: ['Referat'],
  },
  /** A routine like "15 Minuten lesen" names its minutes. */
  minutes: /^(\d{1,3}) Minuten /,
} as const;
