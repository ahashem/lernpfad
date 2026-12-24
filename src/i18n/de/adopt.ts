/** Taking over a whole pack, or parts of it. */
export const adopt = {
  adopt: {
    rest: 'Jeder Test ruht und öffnet drei Wochen vorher. Den Termin tragt ihr ein, sobald ihr ihn kennt.',
    restNeutral:
      'Jeder Test ruht und öffnet drei Wochen vorher. Den Termin trägst du ein, sobald du ihn kennst.',
    week1: 'Woche 1 beginnt am',
    past: 'Diese Woche ist schon vorbei',
    full: 'Kein Tag ist frei',
    noDay: 'Kein Tag gewählt',
    days: (often: string, names: string[]) => `${often}: ${names.join(', ')}`,
    short: (got: number) =>
      `Am ${['zweiten', 'dritten', 'vierten', 'fünften', 'sechsten'][got - 1]!} Tag ist kein Platz`,
    already: 'Habt ihr schon',
    alreadyNeutral: 'Hast du schon',
    create: 'Neu anlegen',
    isNew: 'neu',
    entered: (tests: string[]) => `Schon eingetragen: ${tests.join(', ')}`,
    on: (title: string, date: string) => `${title} am ${date}`,
    and: ' und ',
    confirm: (what: string) => `${what} übernehmen`,
    done: 'Übernommen.',
  },
} as const;
