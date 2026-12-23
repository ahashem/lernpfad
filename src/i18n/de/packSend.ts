/** Sharing several tests and routines as one pack. */
export const packSend = {
  packSend: {
    button: 'Paket teilen',
    file: 'Als Datei teilen',
    check: 'Alles mit Haken geht mit. Lies es vor dem Teilen durch.',
    name: 'Name des Pakets',
    proposedName: (grade: number) => `Klasse ${grade}`,
    start: 'Woche 1 beginnt am',
    startHelp: 'Für ein Halbjahr nehmt ihr die erste Schulwoche.',
    earlier: (n: number) => `Aus früheren Schuljahren (${n})`,
    steps: 'Lernschritte mitschicken',
    stepsHelp:
      'Ohne Haken wird der Link viel kürzer. Tests bekommen dann die üblichen Schritte der App, Routinen behalten ihre.',
    routines: 'Routinen mitschicken',
    noSteps: 'Hat keinen Schritt',
    tooBig: 'Das ist zu viel für einen Link. Teile es als Datei oder wähle weniger aus.',
    tooBigForFile: 'Das ist zu viel für eine Datei. Wähle weniger aus.',
    impossible: 'Das lässt sich nicht teilen. Wähle weniger aus.',
  },
} as const;
