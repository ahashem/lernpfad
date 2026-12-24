/** Only the development page imports this. Outside `t`, so the built app does not carry it. */
export const devStart = {
  title: 'Testkinder',
  note: 'Jeder Knopf löscht die Testkinder (🧪) in diesem Browser und legt ein neues an. Andere Kinder bleiben.',
  now: (names: string[]) => `Jetzt hier: ${names.join(', ') || 'kein Kind'}.`,
  empty: 'Testkinder löschen',
  tour: 'Mit Rundgang und Hinweisen',
  official: 'Mit offiziellem Paket',
  adopted: 'Mit übernommenem Halbjahr',
  schoolType: 'Klasse 5 in Berlin, nach Schulart',
  plain: 'Nur eine Klasse, ohne Bundesland und Schulart',
};
