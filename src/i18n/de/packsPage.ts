/** The page "Pakete" in the settings of one child. */
export const packsPage = {
  packsPage: {
    title: 'Pakete',
    open: 'Pakete ansehen',
    official: 'Offizielle Pakete',
    officialFor: 'Passend zur Klassenstufe, für das Gymnasium in Berlin und Brandenburg.',
    none: (nickname: string) => `Für ${nickname} haben wir noch kein offizielles Paket.`,
    pick: 'Themen für eine Klassenarbeit wählen',
    addSubject: 'Legt das Fach in den Einstellungen an, um die Themen zu nutzen.',
    saved: 'Gespeichert.',
    back: 'Zurück zu den Einstellungen',
  },
} as const;
