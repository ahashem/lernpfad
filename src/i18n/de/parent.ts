import { count } from './format.ts';

/** Screens that only adults or older students open. Can get its own language later. */
export const parent = {
  editor: {
    newTitle: 'Neues Ziel', editTitle: 'Ziel bearbeiten', subject: 'Fach', type: 'Art', typeLabel: 'Eigene Bezeichnung', date: 'Termin', noDate: 'Noch kein Termin', window: 'Ungefährer Zeitraum',
    title: 'Titel', target: 'Ziel (Note oder Wunsch)', source: 'Woher kommt der Stoff?', sourceHint: 'Nur für Eltern sichtbar, zum Beispiel „Checkliste der Lehrkraft“.', sourceHintNeutral: 'Zum Beispiel „Checkliste der Lehrkraft“.',
    provisional: 'Thema ist noch nicht bestätigt', locked: 'Erst drei Wochen vorher öffnen', repeat: 'Wie oft?', startsOn: 'Beginnt am',
    checklist: 'Checkliste', list: 'Liste', paste: 'Einfügen', section: 'Abschnitt', sectionDay: 'Tag für diesen Abschnitt', step: 'Schritt', task: 'Aufgabe', kind: 'Art des Schritts', example: 'Beispiel', hint: 'Tipp', hidden: 'Geheimer Schritt',
    minutes: 'Minuten', book: 'Buch', addSection: 'Abschnitt hinzufügen', addStep: 'Schritt hinzufügen', addTask: 'Aufgabe hinzufügen', details: 'Mehr Angaben',
    emptyList: 'Ohne Eintrag gilt die allgemeine Vorlage.', pasteHelp: 'Eine Zeile pro Schritt. Mit # beginnt ein Abschnitt. So trennst du: Schritt | Aufgabe; Aufgabe | Beispiel',
    pasteLabel: 'Checkliste als Text', preview: 'Vorschau', apply: 'Übernehmen', merge: (k: number, m: number, r: number) => `${count(k, 'Schritt behält', 'Schritte behalten')} ${k === 1 ? 'seinen' : 'ihren'} Fortschritt, ${m} neu, ${r} entfallen`,
    delete: 'Ziel löschen', deleteAsk: 'Dieses Ziel mit allen Häkchen und Einschätzungen löschen? Das lässt sich nicht rückgängig machen.', tooBig: 'Die Checkliste ist zu lang.',
    export: 'Als Pfad-Datei teilen', exportNote: 'Seitenangaben sind in Ordnung, abgeschriebener Buchtext nicht. Es werden keine Daten deines Kindes weitergegeben.', exportNoteNeutral: 'Seitenangaben sind in Ordnung, abgeschriebener Buchtext nicht. Dein Fortschritt wird nicht weitergegeben.',
    which: (what: string, name: string) => `${what}: ${name}`,
  },
  start: {
    title: 'Willkommen beim Lernpfad', intro: 'Alle Daten bleiben in diesem Browser. Es gibt kein Konto.', newChild: 'Neues Kind', haveBackup: 'Ich habe eine Sicherung',
    step: (a: number, b: number) => `Schritt ${a} von ${b}`, who: 'Wer lernt hier?', nickname: 'Spitzname', nicknameHint: 'Bitte keinen vollen Namen.', emoji: 'Bild', emojiOption: (i: number) => `Bild ${i}`, grade: 'Klasse',
    school: 'Ferien und Noten', region: 'Bundesland', regionHint: 'Nur für die Ferien. Du kannst das auslassen.', scale: 'Noten', subjects: 'Fächer', subjectsHint: 'Vorschläge. Wähle, was auf dem Stundenplan steht.',
    custom: 'Eigenes Fach', customAdd: 'Fach hinzufügen', firstGoal: 'Das erste Ziel', finish: 'Los geht es', needName: 'Bitte gib einen Spitznamen ein.', needSubject: 'Bitte wähle mindestens ein Fach.',
    installFirst: 'Auf dem iPhone oder iPad: Lege die Seite zuerst auf den Home-Bildschirm und richte sie dort ein.',
  },
  install: {
    title: 'Auf den Home-Bildschirm legen', why: 'Safari löscht Daten von Webseiten, die sieben Tage lang nicht benutzt werden. Als App auf dem Home-Bildschirm bleiben sie erhalten.',
    steps: ['Tippe auf „Teilen“.', 'Wähle „Zum Home-Bildschirm“.', 'Öffne Lernpfad ab jetzt dort.'], move: 'Die App hat einen eigenen Speicher. Nimm vorhandene Daten mit einer Sicherung mit.', macSteps: ['Öffne das Menü „Ablage“.', 'Wähle „Zum Dock hinzufügen“.', 'Öffne Lernpfad ab jetzt dort.'],
  },
  settings: {
    title: 'Einstellungen', back: 'Zurück zum Pfad', gateTitle: 'Nur für Erwachsene', gateText: 'Halte „Eltern“ auf der Startseite kurz gedrückt.',
    profile: 'Profil', stage: 'Stufe', stageHint: 'Die Stufe bestimmt Schriftgröße, Aufgabenlänge und Feiern.', motto: 'Motto', skin: 'Aussehen', skins: { wald: 'Waldpfad', heft: 'Heft' }, weekGoal: 'Lerntage pro Woche', tasksPerDay: 'Aufgaben pro Tag',
    gate: 'Bearbeiten', gates: { hold: 'Nur nach langem Drücken', none: 'Immer erlaubt' }, gateNote: 'Das lange Drücken ist eine Kindersicherung, kein Passwortschutz.',
    applyStage: (x: string) => `Zurück zu den Werten für ${x}`,
    reading: 'Lesen und Ruhe', textSize: 'Schriftgröße', sizes: { 16: 'Normal', 18: 'Groß', 20: 'Sehr groß' }, headerLine: 'Kopfzeile', headers: { art: 'Bunter Schriftzug', compact: 'Schlicht' },
    party: 'Feiern', parties: { full: 'Mit Konfetti', reduced: 'Dezent', toast: 'Nur eine kurze Meldung' }, readAloud: 'Vorlesen anbieten', wideText: 'Mehr Abstand im Text', calm: 'Ruhiger Modus ohne Bewegung',
    learning: 'Lernen', taskMinutes: 'Minuten pro Aufgabe', mockMinutes: 'Minuten für eine Probearbeit', examWord: 'Wort für die große Arbeit',
    byWeekday: 'Jeder Wochentag anders', weekdays: ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'],
    subjects: 'Fächer', name: 'Name', short: 'Kurzname', color: 'Farbe', icon: 'Symbol', archive: 'Ablegen', unarchive: 'Wieder zeigen', archived: 'Abgelegt', addSubject: 'Fach hinzufügen',
    books: 'Bücher', bookTitle: 'Buchtitel', addBook: 'Buch hinzufügen',
    pause: 'Trage hier Pausen ein, zum Beispiel für eine Reise oder eine Krankheit. An diesen Tagen gibt es keine Aufgaben, und keine Serie endet.',
    holidays: 'Ferien und freie Tage', holidayFrom: 'von', holidayTo: 'bis', addFree: 'Freie Tage hinzufügen', noCalendar: 'Für dieses Schuljahr gibt es keine Feriendaten. Frei sind nur Sonntage und die Tage, die du hier einträgst.',
    noRegion: 'Kein Bundesland gewählt. Frei sind nur Sonntage und die Tage, die du hier einträgst.', calendarFrom: (y: string, src: string, d: string) => `Feriendaten ${y}. Quelle: ${src}, Stand ${d}.`, badRange: 'Das Ende liegt vor dem Anfang.',
    storage: 'Speicher und Sicherung', persistent: 'Dauerhaft gespeichert', evictable: 'Kann vom Browser gelöscht werden', memory: 'Fortschritt wird gerade nicht gespeichert.', askPersist: 'Dauerhaft speichern',
    storageNote: 'Die Daten gehören zu genau dieser Webadresse und diesem Browser.', backup: 'Sicherung speichern', restore: 'Sicherung laden', lastBackup: (d: string) => `Letzte Sicherung: ${d}`, noBackup: 'Noch keine Sicherung', backupDue: 'Eine neue Sicherung ist sinnvoll.', backupAll: 'Sicherung für alle Kinder', allName: 'alle',
    files: 'Pfad-Dateien', filesText: 'Eine Pfad-Datei enthält eine Checkliste ohne Daten deines Kindes.', filesTextNeutral: 'Eine Pfad-Datei enthält eine Checkliste ohne deinen Fortschritt.', importPath: 'Pfad-Datei laden', importOld: 'Daten der alten Seite laden',
    year: 'Neues Schuljahr', yearText: 'Alte Ziele werden abgelegt. XP, Abzeichen und Pokale bleiben.', yearStart: 'Neues Schuljahr vorbereiten', yearPreview: 'Das ändert sich', yearGoals: (c: number) => `${count(c, 'offenes Ziel wird', 'offene Ziele werden')} abgelegt`, yearConfirm: 'Schuljahr starten', yearDone: 'Das neue Schuljahr ist eingerichtet.', yearKeep: 'Einstellungen beibehalten', yearNone: 'Klasse 13 ist die letzte Klasse.',
    change: (what: string, a: string, b: string) => `${what}: ${a} → ${b}`,
    deleteProfile: 'Profil löschen', deleteText: (x: string) => `Alle Daten von ${x} werden gelöscht. Das lässt sich nicht rückgängig machen.`, deleteType: (x: string) => `Gib zur Bestätigung „${x}“ ein`,
  },
  restore: {
    title: 'Sicherung laden', choose: 'Datei auswählen', goals: (c: number) => count(c, 'Ziel', 'Ziele'), lastDay: (d: string) => `letzter Lerntag ${d}`, noDay: 'noch kein Lerntag', exists: 'Dieses Profil gibt es hier schon.', replace: 'Ersetzen', copy: 'Als Kopie hinzufügen', skip: 'Auslassen', add: 'Hinzufügen',
    confirm: 'Jetzt laden', done: 'Die Sicherung ist geladen.', pick: 'Was soll passieren?', needPick: 'Bitte wähle für jedes vorhandene Profil, was passieren soll.', none: 'Diese Sicherung enthält kein Profil.',
  },
  importPath: { title: 'Pfad-Datei laden', forGrade: (g: number) => `Erstellt für Klasse ${g}`, steps: (s: number, t: number) => `${count(s, 'Schritt', 'Schritte')}, ${count(t, 'Aufgabe', 'Aufgaben')}`, confirm: 'Als neues Ziel anlegen', done: 'Das Ziel ist angelegt.' },
  importOld: {
    title: 'Daten der alten Seite', summary: (g: number, ticks: number, ratings: number, days: number) => `${count(g, 'Ziel', 'Ziele')}, ${count(ticks, 'Häkchen', 'Häkchen')}, ${count(ratings, 'Einschätzung', 'Einschätzungen')}, ${count(days, 'Lerntag', 'Lerntage')}`,
    orphans: (c: number) => `${count(c, 'Häkchen passt', 'Häkchen passen')} zu keiner heutigen Aufgabe. ${c === 1 ? 'Es zählt' : 'Sie zählen'} weiter für die XP.`, xp: (x: number) => `${x} XP bleiben erhalten.`, confirm: 'Übernehmen', done: 'Die alten Daten sind übernommen.', oldTask: 'Frühere Aufgabe', oldStep: 'Früherer Schritt', oldGoal: 'Früheres Ziel',
    into: (x: string) => `Die Daten kommen zum Profil ${x} dazu.`, twice: 'Diese Daten wurden schon übernommen.',
  },
  fileError: {
    json: 'Diese Datei ist keine gültige JSON-Datei.', size: 'Diese Datei ist zu groß.', format: 'Diese Datei passt nicht zu Lernpfad.', newer: 'Diese Datei stammt aus einer neueren Version. Aktualisiere zuerst diese Seite.',
    limits: 'Diese Datei enthält zu viele oder zu lange Einträge.', broken: 'Diese Datei ist beschädigt. Es wurde nichts geändert.',
  },
  legal: {
    imprint: 'Impressum', privacy: 'Datenschutz', missing: 'Hier fehlen noch die Angaben der Betreiberin oder des Betreibers. Sie werden in der Datei site.config.ts eingetragen.', back: 'Zurück',
  },
} as const;
