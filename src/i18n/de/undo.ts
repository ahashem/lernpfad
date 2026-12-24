/** Taking back what was adopted from a pack. */
const day = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long' });

export const undo = {
  undo: {
    taken: (name: string, at: number) => `Übernommen für ${name}, ${day.format(at)}`,
    action: 'Rückgängig machen',
    actionFor: (name: string, title: string) => `${title} für ${name} rückgängig machen`,
    ask: (name: string) => `Für ${name} rückgängig machen?`,
    goes: 'Das wird entfernt:',
    nothing: 'Es wird nichts entfernt.',
    stays: 'Das bleibt, weil ihr damit gearbeitet oder etwas geändert habt:',
    staysNeutral: 'Das bleibt, weil du damit gearbeitet oder etwas geändert hast:',
    subject: (name: string) => `Fach ${name}`,
    shelved: (name: string) => `Fach ${name} wird wieder abgelegt`,
    done: 'Rückgängig gemacht.',
    remove: 'Aus den Fundstücken entfernen?',
    removeNote:
      'Die übernommenen Tests und Routinen bleiben. Ihr könnt sie danach nicht mehr zusammen zurücknehmen.',
    removeNoteNeutral:
      'Die übernommenen Tests und Routinen bleiben. Du kannst sie danach nicht mehr zusammen zurücknehmen.',
  },
} as const;
