/** Taking over a whole pack, or parts of it. */
export const adopt = {
  adopt: {
    rest: 'Jeder Test ruht, bis ihr seinen Termin eintragt.',
    already: 'Habt ihr schon',
    create: 'Neu anlegen',
    isNew: 'neu',
    entered: (tests: string[]) => `Schon eingetragen: ${tests.join(', ')}`,
    on: (title: string, date: string) => `${title} am ${date}`,
    and: ' und ',
    confirm: (what: string) => `${what} übernehmen`,
    done: 'Übernommen.',
  },
} as const;
