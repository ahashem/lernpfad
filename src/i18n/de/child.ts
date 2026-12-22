import type { BadgeId } from '../../config/badges.ts';
import type { SubjectKey } from '../../config/subjects.ts';
import type { GoalType, Level, Outcome, Repeat, StageId, StepKind, SwatchId } from '../../domain/types.ts';

import { count, longDate, shortDate } from './format.ts';

/** Everything the child sees, plus words that both share. Stays in the school language. */
export const child = {
  lang: 'de',
  app: {
    name: 'Lernpfad', loading: 'Einen Moment …', notSaved: 'Fortschritt wird gerade nicht gespeichert.',
    update: 'Neue Version verfügbar', updateNow: 'Jetzt aktualisieren', skip: 'Zum Inhalt springen',
    error: 'Das hat nicht geklappt. Bitte versuche es noch einmal.', footer: 'Seiten',
  },
  common: {
    save: 'Speichern', cancel: 'Abbrechen', close: 'Schließen', back: 'Zurück', next: 'Weiter', add: 'Hinzufügen', remove: 'Entfernen',
    delete: 'Löschen', up: 'Nach oben', down: 'Nach unten', edit: 'Bearbeiten', later: 'Später', done: 'Fertig', yes: 'Ja', none: 'Keine Angabe',
    of: (a: number, b: number) => `${a} von ${b}`, date: (d: Date) => longDate(d), dateShort: (d: Date) => shortDate(d),
  },
  grade: (g: number) => `Klasse ${g}`,
  stage: {
    S1: { name: 'Klasse 1 bis 2', exam: 'Lernkontrolle', motto: 'Ich kann das!' },
    S2: { name: 'Klasse 3 bis 4', exam: 'Klassenarbeit', motto: 'Schritt für Schritt' },
    S3: { name: 'Klasse 5 bis 6', exam: 'Klassenarbeit', motto: 'Sicher zur Note 1' },
    S4: { name: 'Klasse 7 bis 10', exam: 'Klassenarbeit', motto: 'Mein Plan' },
    S5: { name: 'Klasse 11 bis 13', exam: 'Klausur', motto: 'Mein Plan' },
  } satisfies Record<StageId, { name: string; exam: string; motto: string }>,
  subject: {
    de: ['Deutsch', 'Deu'], ma: ['Mathe', 'Mathe'], en: ['Englisch', 'Eng'], la: ['Latein', 'Latein'], fr: ['Französisch', 'Franz'],
    es: ['Spanisch', 'Span'], su: ['Sachunterricht', 'Sach'], nawi: ['Naturwissenschaften', 'NaWi'], bio: ['Biologie', 'Bio'],
    ch: ['Chemie', 'Chemie'], ph: ['Physik', 'Physik'], gewi: ['Gesellschaftswissenschaften', 'GeWi'], ek: ['Erdkunde', 'Erdk'],
    ge: ['Geschichte', 'Gesch'], po: ['Politik', 'Politik'], wi: ['Wirtschaft', 'Wirt'], inf: ['Informatik', 'Info'], ku: ['Kunst', 'Kunst'],
    mu: ['Musik', 'Musik'], sp: ['Sport', 'Sport'], re: ['Religion', 'Reli'], et: ['Ethik', 'Ethik'], phil: ['Philosophie', 'Philo'], psy: ['Psychologie', 'Psych'],
  } satisfies Record<SubjectKey, [string, string]>,
  allSubjects: ['Alle Fächer', 'Alle'],
  swatch: {
    red: 'Rot', orange: 'Orange', amber: 'Bernstein', olive: 'Oliv', leaf: 'Blattgrün', green: 'Grün', emerald: 'Smaragd', teal: 'Petrol',
    cyan: 'Cyan', blue: 'Blau', indigo: 'Indigo', violet: 'Violett', magenta: 'Magenta', rose: 'Rosé', slate: 'Schiefer', brown: 'Braun',
  } satisfies Record<SwatchId, string>,
  icon: {
    writing: 'Schreiben', 'math-symbols': 'Rechenzeichen', language: 'Sprache', 'building-arch': 'Bogen', messages: 'Gespräch', speakerphone: 'Megafon',
    'plant-2': 'Pflanze', microscope: 'Mikroskop', leaf: 'Blatt', flask: 'Kolben', atom: 'Atom', 'map-2': 'Karte', world: 'Weltkugel', hourglass: 'Sanduhr',
    scale: 'Waage', coin: 'Münze', 'device-laptop': 'Laptop', palette: 'Farbpalette', music: 'Musik', run: 'Laufen', 'heart-handshake': 'Hände', 'book-2': 'Buch', brain: 'Gehirn',
  } as Record<string, string>,
  region: {
    'DE-BW': 'Baden-Württemberg', 'DE-BY': 'Bayern', 'DE-BE': 'Berlin', 'DE-BB': 'Brandenburg', 'DE-HB': 'Bremen', 'DE-HH': 'Hamburg', 'DE-HE': 'Hessen',
    'DE-MV': 'Mecklenburg-Vorpommern', 'DE-NI': 'Niedersachsen', 'DE-NW': 'Nordrhein-Westfalen', 'DE-RP': 'Rheinland-Pfalz', 'DE-SL': 'Saarland',
    'DE-SN': 'Sachsen', 'DE-ST': 'Sachsen-Anhalt', 'DE-SH': 'Schleswig-Holstein', 'DE-TH': 'Thüringen',
  } as Record<string, string>,
  scale: { none: 'Keine Noten', 'de-1-6': 'Noten 1 bis 6', 'de-0-15': '0 bis 15 Punkte', custom: 'Eigene Angaben' } as Record<string, string>,
  goalType: { exam: 'Klassenarbeit', vocab: 'Vokabeltest', test: 'Test', homework: 'Hausaufgabe', project: 'Projekt', routine: 'Routine' } satisfies Record<GoalType, string>,
  stepKind: { learn: 'Lernen', mock: 'Probearbeit', review: 'Wiederholen' } satisfies Record<StepKind, string>,
  template: {
    exam: [
      { title: 'Vorbereitung', steps: ['Themen oder Checkliste der Lehrkraft eintragen', 'Hefteinträge zum Thema durchlesen', 'Hausaufgaben der letzten Wochen anschauen'] },
      { title: 'Üben', steps: ['Übungsaufgaben aus dem Buch machen', 'Fehler verbessern und Fragen klären', 'Probearbeit mit Uhr üben'] },
      { title: 'Endspurt', steps: ['Am Vortag: kurz wiederholen, Tasche packen, früh schlafen'] },
    ],
    vocab: [
      { title: 'Vorbereitung', steps: ['Lektion und Seiten eintragen', 'Alle Vokabeln einmal laut lesen'] },
      { title: 'Üben', steps: ['Deutsch abdecken und die Fremdsprache sagen', 'Fremdsprache abdecken und Deutsch sagen', 'Schwierige Wörter markieren und extra üben', 'Wörter schriftlich üben'] },
      { title: 'Endspurt', steps: ['Abfragen lassen: Probe-Test'] },
    ],
    test: [
      { title: 'Vorbereitung', steps: ['Themen des Tests eintragen', 'Hefteinträge durchlesen'] },
      { title: 'Üben', steps: ['Aufgaben aus dem Buch üben', 'Probe-Test machen'] },
    ],
    homework: [{ title: 'Hausaufgabe', steps: ['Hausaufgabe erledigen'] }],
    project: [
      { title: 'Planen', steps: ['Thema und Vorgaben der Lehrkraft eintragen', 'Material sammeln', 'Gliederung aufschreiben'] },
      { title: 'Umsetzen', steps: ['Ersten Entwurf machen', 'Rückmeldung holen und verbessern'] },
      { title: 'Abschluss', steps: ['Vortrag laut üben oder Text noch einmal lesen', 'Alles für die Abgabe bereitlegen'] },
    ],
    habit: [{ title: 'Gewohnheit', steps: ['10 Minuten lesen', 'Ranzen packen'] }],
    routine: [
      { title: 'Routine', steps: ['Hausaufgaben erledigt', 'Heft und Mappe in Ordnung', '10 Minuten wiederholen', 'Wochenrückblick: Was war schwer?'] },
    ],
  } satisfies Record<GoalType | 'habit', { title: string; steps: string[] }[]>,
  repeat: { once: 'Einmal', daily: 'Jeden Tag', weekly: 'Jede Woche' } satisfies Record<Repeat, string>,
  goalTitle: { exam: (s: string, w: string) => `${w} ${s}`, vocab: (s: string) => `Vokabeltest ${s}`, test: (s: string) => `Test ${s}`, homework: (s: string) => `Hausaufgabe ${s}`, project: (s: string) => `Projekt ${s}`, routine: (s: string) => `Routine ${s}` } satisfies Record<GoalType, (subject: string, word: string) => string>,

  rank: ['Neuling', 'Entdecker', 'Pfadfinder', 'Kartenleser', 'Bergsteiger', 'Gipfelstürmer', 'Profi', 'Legende'],
  header: {
    xp: (xp: number, toNext: number, level: number) => `${xp} XP · noch ${toNext} bis Level ${level}`,
    level: (l: number) => `Level ${l}`, days: (a: number, b: number) => `Lerntage diese Woche: ${a} von ${b}`, daysShort: 'Lerntage',
    badges: 'Abzeichen', badgesLabel: (c: number) => `Abzeichen, ${c} geschafft`, profile: (name: string) => `Profil wechseln, jetzt ${name}`,
    parents: 'Eltern', parentsEnd: 'Eltern-Modus beenden', edit: 'Bearbeiten', editEnd: 'Bearbeiten beenden',
    hold: 'Für Erwachsene: kurz gedrückt halten.', backupDue: 'Sicherung empfohlen', settings: 'Einstellungen',
    parentHint: 'Hier geht es später wieder zum Bearbeiten. Zum Öffnen kurz gedrückt halten.', gotIt: 'Verstanden',
    editHint: 'Hier kannst du deine Ziele jederzeit bearbeiten.',
  },
  time: {
    left: (days: number) => (days <= 0 ? 'heute!' : days === 1 ? 'morgen!' : `in ${days} Tagen`),
    open: 'Termin offen', done: 'geschafft ✓', over: 'vorbei', minutes: (m: number) => `ca. ${m} Min.`, from: (d: string) => `ab ${d}`, daily: 'jeden Tag', weekly: 'jede Woche', once: 'Routine', stillOpen: 'noch offen',
  },
  today: {
    title: 'Heute', intro: (c: number, min: number, swap: boolean) => `${count(c, 'kleine Aufgabe', 'kleine Aufgaben')}, ca. ${min} Min.${swap ? ' Tauschen erlaubt.' : ''}`,
    doneTitle: 'Fertig für heute!', doneText: 'Mehr ist heute nicht nötig.', freeTitle: 'Heute frei', freeText: 'Gerade ist nichts offen.', dayOff: 'Heute ist Pause.',
    way: 'Weg zum nächsten Test', wayLabel: (a: number, b: number) => `${a} von ${b} Aufgaben für die nächsten Tests erledigt`,
    nextTest: (title: string, when: string) => `${title}, ${when}`, swap: 'Tauschen', swapLabel: (x: string) => `Aufgabe tauschen: ${x}`, noSwap: 'Gerade gibt es keine andere Aufgabe.',
    routines: 'Tägliche Routinen', replan: 'Heute neu planen', region: 'Aufgaben für heute',
  },
  homework: { subject: 'Fach', add: 'Hausaufgabe', title: 'Neue Hausaufgabe', what: 'Was ist zu tun?', placeholder: 'S. 34, Nr. 2', due: 'Bis wann?', save: 'Eintragen', need: 'Bitte schreib auf, was zu tun ist.' },
  subjects: { title: 'Fächer', open: (c: number) => count(c, 'Ziel', 'Ziele') },
  goals: {
    title: 'Ziele', add: 'Neues Ziel', routines: (c: number) => `Routinen (${c})`, later: (c: number) => `Später (${c})`, finished: (c: number) => `Geschafft (${c})`,
    empty: 'Hier gibt es noch kein Ziel.', emptyParent: 'Lege das erste Ziel an, zum Beispiel den nächsten Test.', emptyChild: 'Frag eine erwachsene Person, ob ihr zusammen eins anlegt.',
    safe: (a: number, b: number) => `${a} von ${b} Etappen sicher`, provisional: 'Thema noch nicht bestätigt', placeholder: 'Allgemeine Vorlage. Trage ein, was die Lehrkraft vorgibt.',
    lockedDate: 'Öffnet drei Wochen vor dem Termin.', lockedNoDate: 'Öffnet, sobald der Termin feststeht.', lockedStart: (d: string) => `Beginnt am ${d}.`,
    target: (x: string) => `Ziel: ${x}`, progress: (a: number, b: number) => `${a} von ${b} Aufgaben`, lookBack: 'Rückblick', markDone: 'Als geschafft ablegen', reopen: 'Wieder öffnen',
    source: (x: string) => `Quelle: ${x}`,
  },
  map: {
    label: 'Lernpfad', summit: 'Gipfel', secret: 'Geheimer Schritt', next: 'als Nächstes', notyet: 'noch nicht vorgeschlagen', locked: 'noch gesperrt',
    stop: (i: number, title: string, bits: string[]) => [`${i}. ${title}`, ...bits].join(', '), done: (a: number, b: number) => `${a} von ${b} erledigt`,
    openAnyway: 'Trotzdem öffnen', notyetText: 'Dieser Teil kommt später dran. Du darfst ihn schon öffnen.', summitDone: 'Gipfel erreicht',
  },
  step: {
    tasks: 'Meine Aufgaben', howSafe: 'Wie sicher bist du jetzt?', reset: 'Zurücksetzen', resetAsk: 'Häkchen und Einschätzung von diesem Schritt löschen? Deine Lerntage und Abzeichen bleiben.',
    superTitle: 'Wirklich super?', superAsk: 'Hast du gerade eine Aufgabe dazu ohne Buch und ohne Hilfe geschafft?', superYes: 'Ja, ohne Hilfe', superNo: 'Noch mit Hilfe',
    run: (d: number) => `Serie: ${count(d, 'Tag', 'Tage')} am Stück`, runStart: 'Hake heute alles ab, dann beginnt deine Serie.', read: 'Vorlesen', stopRead: 'Vorlesen beenden',
    pick: 'Tippe auf eine Station, dann siehst du hier deine Aufgaben.', noTasks: 'Hier gibt es keine einzelnen Aufgaben.', mock: (m: number) => `Probearbeit: ${m} Minuten mit Uhr`,
    lockedText: 'Dieser Schritt ist noch gesperrt.', panel: 'Schritt', hint: (x: string) => `Tipp: ${x}`,
  },
  level: { 1: 'noch nicht', 2: 'nicht so gut', 3: 'ganz gut', 4: 'super' } satisfies Record<Level, string>,
  outcome: { 1: 'lief gut', 2: 'ging so', 3: 'schwer' } satisfies Record<Outcome, string>,
  lookBack: {
    title: 'Rückblick', ask: 'Wie lief es im Test?', own: (x: string) => `Eigene Einschätzung: ${x}`, noOwn: 'Keine eigene Einschätzung', result: (x: string) => `Im Test: ${x}`,
    note: 'Notiz zum Ergebnis (freiwillig)', child: 'So hast du dich eingeschätzt, und so lief es.', due: 'Der Test ist vorbei. Wie lief es?', open: 'Rückblick öffnen',
  },
  cup: { title: 'Pokale', names: ['Bronze', 'Silber', 'Gold', 'Diamant'], none: 'Noch kein Pokal', next: (a: number, b: number) => `${a} von ${b} sicheren Schritten`, all: 'Alle Pokale geschafft' },
  badge: {
    'first-rating': ['Erster Blick', 'Schätze einen Schritt ein.'],
    'all-rated': ['Alles eingeschätzt', 'Schätze alle Schritte eines Ziels ein.'],
    improved: ['Dazugelernt', 'Verbessere dich nach einem ehrlichen „noch nicht“.'],
    leap: ['Großer Sprung', 'Komm von „noch nicht“ bis „super“.'],
    'section-safe': ['Etappe sicher', 'Schätze alle Schritte eines Abschnitts mit „ganz gut“ oder besser ein.'],
    'goal-super': ['Gipfelblick', 'Schätze ein ganzes Ziel mit „super“ ein.'],
    'week-goal': ['Wochenziel', 'Erreiche dein Wochenziel an Lerntagen.'],
    'early-start': ['Früh dran', 'Fange 7 Tage vor einem Test an.'],
    'ticks-10': ['10 Aufgaben', 'Erledige 10 Aufgaben.'],
    'ticks-50': ['50 Aufgaben', 'Erledige 50 Aufgaben.'],
    'ticks-100': ['100 Aufgaben', 'Erledige 100 Aufgaben.'],
    'mock-1': ['Probelauf', 'Mache eine Probearbeit.'],
    'mock-2': ['Doppelt geprobt', 'Mache zwei Probearbeiten für ein Ziel.'],
    calibrated: ['Gut eingeschätzt', 'Deine Einschätzung passt zum Test.'],
    'three-subjects': ['Vielseitig', 'Übe in drei Fächern.'],
    'routine-3': ['Routine gestartet', 'Mache eine Routine an 3 Tagen.'],
    'routine-30': ['Routine gefestigt', 'Mache eine Routine an 30 Tagen.'],
    'routine-run-7': ['7 Tage Routine', 'Schaffe deine Routine 7 Tage am Stück.'],
  } satisfies Record<BadgeId, [string, string]>,
  badges: { title: 'Pokale und Abzeichen', list: 'Abzeichen', earned: 'geschafft', open: 'noch offen' },
  party: {
    go: 'Weiter so!', cup: (cup: string, subject: string) => `${cup}-Pokal in ${subject}!`, 'goal-super': 'Alles super!', 'goal-done': 'Alle Aufgaben geschafft!', mock: 'Probearbeit geschafft!',
    'section-done': 'Abschnitt geschafft!', 'section-safe': 'Abschnitt sicher!', week: 'Wochenziel erreicht!', badge: (x: string) => `Neues Abzeichen: ${x}!`,
    opened: (c: number) => (c === 1 ? 'Ein neuer Schritt ist offen.' : `${c} neue Schritte sind offen.`),
    text: { cup: 'So viele sichere Schritte hast du schon.', goal: 'Du hast dieses Ziel gut vorbereitet.', section: 'Der nächste Abschnitt wartet auf dich.', week: 'So viele Lerntage hattest du dir vorgenommen.', mock: 'Jetzt weißt du, wie sich der Test anfühlt.' },
  },
  switcher: { title: 'Wer lernt?', add: 'Neues Kind', current: 'gerade aktiv' },
} as const;
