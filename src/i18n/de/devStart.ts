/** Only the development page imports this. Outside `t`, so the built app does not carry it. */
export const devStart = {
  title: 'Testkinder',
  note: 'Jeder Knopf löscht alle Kinder und Fundstücke in diesem Browser unter dieser Adresse und fängt neu an.',
  now: (names: string[]) => `Jetzt hier: ${names.join(', ') || 'kein Kind'}.`,
  empty: 'Ohne Kind',
  official: 'Mit offiziellem Paket',
  adopted: 'Mit übernommenem Halbjahr',
  schoolType: 'Klasse 5 in Berlin, nach Schulart',
  plain: 'Nur eine Klasse, ohne Bundesland und Schulart',
};
