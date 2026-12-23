/** The opened packs, "Fundstücke". */
const day = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long' });

export const shelf = {
  shelf: {
    title: 'Fundstücke',
    intro: 'Pakete, die andere mit dir geteilt haben.',
    empty: 'Noch nichts da. Öffnet ihr einen geteilten Link, findet ihr ihn hier wieder.',
    note: 'Höchstens 30 bleiben hier. Zuerst gehen die, die ihr nur angesehen habt. Was ihr übernommen habt, bleibt auch ohne das Paket.',
    klasse: (grade: number) => `Klasse ${grade}`,
    subjects: (n: number) => `${n} Fächer`,
    seen: (at: number) => `Angesehen, ${day.format(at)}`,
    show: 'Ansehen',
    showOne: (title: string) => `${title} ansehen`,
    remove: 'Entfernen',
    removeOne: (title: string) => `${title} entfernen`,
    unnamed: 'Unbekanntes Paket',
    gone: 'Dieses Paket ist nicht mehr in den Fundstücken.',
    unsaved: 'Dieses Paket ließ sich nicht in den Fundstücken speichern.',
    back: 'Zurück zu den Fundstücken',
  },
} as const;
