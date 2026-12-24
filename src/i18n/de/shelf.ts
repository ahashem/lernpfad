import { APP_NAME } from '../appName.ts';

/** The opened packs, "Fundstücke". */
const day = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long' });

export const shelf = {
  shelf: {
    title: 'Fundstücke',
    intro: 'Pakete, die andere mit euch geteilt haben.',
    introNeutral: 'Pakete, die andere mit dir geteilt haben.',
    empty: 'Noch nichts da. Öffnet ihr einen geteilten Link, findet ihr ihn hier wieder.',
    emptyNeutral: 'Noch nichts da. Öffnest du einen geteilten Link, findest du ihn hier wieder.',
    note: 'Höchstens 30 bleiben hier. Zuerst gehen die, die ihr nur angesehen habt. Was ihr übernommen habt, bleibt auch ohne das Paket.',
    noteNeutral:
      'Höchstens 30 bleiben hier. Zuerst gehen die, die du nur angesehen hast. Was du übernommen hast, bleibt auch ohne das Paket.',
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
    fromStart: 'Geteiltes Paket öffnen',
    paste: 'Link einfügen',
    open: 'Öffnen',
    noLink: 'Darin steht kein Link zu einem Paket.',
    file: 'Datei öffnen',
    homeScreen: `Nutzt ihr ${APP_NAME} vom Home-Bildschirm? Dort kommt dieser Link nicht an. Kopiert ihn und fügt ihn dort unter ‚Fundstücke‘ ein.`,
    homeScreenNeutral: `Nutzt du ${APP_NAME} vom Home-Bildschirm? Dort kommt dieser Link nicht an. Kopiere ihn und füge ihn dort unter ‚Fundstücke‘ ein.`,
    copy: 'Link kopieren',
  },
} as const;
