/** A string is a paragraph, a list of strings is a bullet list. */
interface LegalSection {
  title?: string;
  blocks: (string | string[])[];
}
export interface Owner {
  owner: string;
  email: string;
}

const contact = ({ owner, email }: Owner): string[] => [
  owner,
  ...(email ? [`E-Mail: ${email}`] : []),
];

const imprint = (who: Owner): LegalSection[] => [
  {
    blocks: [
      'Anbieter dieser Website:',
      ...contact(who),
      'Diese Website ist ein kostenloses, nicht kommerzielles Angebot. Sie enthält keine Werbung.',
    ],
  },
];

const privacy = (who: Owner): LegalSection[] => [
  {
    title: 'Kurz erklärt für Kinder',
    blocks: [
      [
        'Was du hier einträgst, bleibt auf deinem Gerät. Ich kann es nicht sehen.',
        'Nimm einen Spitznamen, nicht deinen ganzen Namen.',
        'Damit die Seite zu dir kommt, braucht eine Firma kurz die Internet-Adresse deines Geräts. Die Firma heißt GitHub.',
        'In einer Sicherung steht alles, was du eingetragen hast. Gib die Datei nur Menschen, denen du vertraust.',
        'Du hast eine Frage? Frag deine Eltern.',
      ],
    ],
  },
  { title: 'Wer verantwortlich ist', blocks: contact(who) },
  {
    title: 'Das Wichtigste',
    blocks: [
      'Diese App hat keine Benutzerkonten, keine Werbung und kein Tracking. Alles, was ihr eintragt, wird nur in eurem Browser gespeichert und nicht an mich übertragen. Beim Laden der Website verarbeitet der Webhoster technische Daten wie die IP-Adresse.',
    ],
  },
  {
    title: 'Was die App auf eurem Gerät speichert',
    blocks: [
      'Die App speichert im Browser, was sie zum Arbeiten braucht:',
      [
        'Profil: Spitzname, Emoji, Klassenstufe, Schuljahr, Bundesland (falls angegeben), Motto und Einstellungen',
        'Lernen: Fächer, Bücher, Ziele mit Terminen, Aufgaben und eigene Texte',
        'Fortschritt: erledigte Aufgaben und Selbsteinschätzungen (mit Zeitpunkt, auch wenn ihr sie zurücknehmt), Ergebnisse mit Notizen, Lerntage, freie Tage, Abzeichen und der Plan für den Tag',
        'Technik: welches Profil zuletzt offen war, das gewählte Aussehen, der Zeitpunkt der letzten Sicherung und die Dateien der App, damit sie ohne Internet funktioniert',
      ],
      'Ich habe keinen Zugriff auf diese Daten. Die Speicherung ist unbedingt erforderlich, damit die App das tun kann, wofür ihr sie öffnet (§ 25 Abs. 2 Nr. 2 TDDDG). Cookies setzt die App nicht.',
      'Die Daten bleiben gespeichert, bis ihr sie löscht oder der Browser sie entfernt. Ein einzelnes Profil löscht ihr in den Einstellungen der App. Alles zusammen löscht ihr in den Einstellungen des Browsers unter den Website-Daten.',
      'Die Daten gehören zu genau dieser Webadresse. Die Adresse ist vorläufig. Zieht die App um, kommen die Daten nicht von selbst mit. Ihr nehmt sie mit einer Sicherung mit.',
    ],
  },
  {
    title: 'Sicherungen und andere Dateien',
    blocks: [
      'Ihr könnt eine Sicherung als Datei speichern. Sie enthält alle Angaben der ausgewählten Profile und ist nicht verschlüsselt. Bei der Sicherung eines einzelnen Profils steht der Spitzname auch im Dateinamen.',
      'Ein einzelnes Ziel könnt ihr als Pfad-Datei teilen. Darin stehen Fach, Klassenstufe, Titel, Quelle und die Schritte mit ihren Aufgaben, aber kein Spitzname, kein Termin und kein Fortschritt.',
      'Ihr entscheidet, wo eine Datei liegt und wer sie bekommt. Auf Handys und Tablets öffnet sich dafür das Teilen-Menü des Geräts. Schickt ihr die Datei dort an eine andere App, gelten deren Datenschutzregeln. Dateien, die ihr in die App ladet, werden nur auf eurem Gerät gelesen.',
    ],
  },
  {
    title: 'Vorlesen',
    blocks: [
      'Beim Vorlesen nutzt die App nur deutsche Stimmen, die der Browser als auf dem Gerät vorhanden meldet. Gibt es keine, erscheint der Knopf nicht.',
    ],
  },
  {
    title: 'Was beim Laden der Website passiert',
    blocks: [
      'Die Website liegt bei GitHub Pages, einem Dienst von GitHub. In Europa ist das die GitHub B.V., Prins Bernhardplein 200, 1097 JB Amsterdam, Niederlande. Beim Aufruf, und später bei der Suche nach einer neuen Version, verarbeitet GitHub technische Daten. Dazu gehören die IP-Adresse, der Zeitpunkt, die abgerufene Datei und Angaben zu Browser und Betriebssystem.',
      'GitHub speichert die IP-Adresse nach eigenen Angaben aus Sicherheitsgründen, auch wenn ihr dort kein Konto habt. Eine feste Frist nennt GitHub nicht.',
      'Ohne diese Daten kann die Website nicht ausgeliefert und nicht vor Angriffen geschützt werden. Darin liegt mein berechtigtes Interesse (Art. 6 Abs. 1 Buchstabe f DSGVO).',
      'GitHub nennt sich in seiner Datenschutzerklärung selbst als Verantwortlichen für die Daten, die bei der Nutzung seiner Dienste anfallen. Sie steht unter docs.github.com/site-policy/privacy-policies/github-general-privacy-statement.',
      'GitHub kann die Daten auch in den USA verarbeiten. Dafür nutzt GitHub nach eigenen Angaben die Standardvertragsklauseln der EU und nimmt am EU-US-Datenschutzrahmen teil, für den ein Angemessenheitsbeschluss der EU-Kommission gilt.',
      'GitHub zeigt mir weder die IP-Adressen noch Zahlen zu den Aufrufen dieser App.',
    ],
  },
  ...(who.email
    ? [
        {
          title: 'Wenn ihr mir schreibt',
          blocks: [
            'Schreibt ihr mir eine E-Mail, verarbeite ich eure Adresse und den Inhalt, um zu antworten. Das ist mein berechtigtes Interesse (Art. 6 Abs. 1 Buchstabe f DSGVO). Auch mein E-Mail-Anbieter verarbeitet die Nachricht. Ich lösche sie, sobald ich sie für die Antwort und für Rückfragen nicht mehr brauche.',
            'Bitte schickt keine Sicherungsdateien und keine vollen Namen von Kindern.',
          ],
        },
      ]
    : []),
  {
    title: 'Eure Rechte',
    blocks: [
      'Ihr habt das Recht auf Auskunft, Berichtigung, Löschung und Einschränkung der Verarbeitung. Eine Nachricht an die Adresse oben genügt. Was nur auf eurem Gerät liegt, kann ich nicht einsehen oder löschen. Das könnt ihr dort selbst.',
      'Ihr könnt euch auch bei einer Datenschutzaufsicht beschweren, zum Beispiel in dem Bundesland, in dem ihr wohnt.',
      'Ihr müsst mir keine Daten geben. Ohne die technischen Daten beim Aufruf lässt sich die Website aber nicht laden. Automatische Entscheidungen über euch gibt es nicht.',
    ],
  },
  {
    title: 'Euer Widerspruchsrecht',
    blocks: [
      'Ihr könnt der Verarbeitung, die auf einem berechtigten Interesse beruht, jederzeit aus Gründen widersprechen, die sich aus eurer besonderen Situation ergeben (Art. 21 DSGVO).',
    ],
  },
  { blocks: ['Stand: Dezember 2026'] },
];

export const legalText = { imprint, privacy };
