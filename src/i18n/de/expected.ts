/** A test whose day is not known yet. */
export const expected = {
  expected: {
    field: 'Ungefähr in der Woche vom',
    about: (from: string, to: string) => `etwa ${from} bis ${to}`,
    open: 'Termin noch offen',
    which: 'Welcher Test ist es?',
    other: 'Ein anderer Test',
    locked: (when: string) => `Geplant ${when}. Öffnet drei Wochen vorher.`,
  },
};
