import { shareOn } from '../../config/flags.ts';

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
        'Damit die Seite zu dir kommt, braucht eine Firma kurz die Internet-Adresse deines Geräts. Die Firma heißt Cloudflare.',
        'In einer Sicherung steht alles, was du eingetragen hast. Gib die Datei nur Menschen, denen du vertraust.',
        ...(shareOn()
          ? [
              'Wird ein Ziel oder ein Paket geteilt, gehen die Texte daraus mit. Link und Datei nur an Menschen schicken, denen ihr vertraut.',
            ]
          : []),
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
        'Profil: Spitzname, Emoji, Klassenstufe, Schuljahr, Bundesland und Schulart (falls angegeben), Motto und Einstellungen',
        'Lernen: Fächer, Bücher, Ziele mit Terminen, Aufgaben und eigene Texte',
        'Fortschritt: erledigte Aufgaben und Selbsteinschätzungen (mit Zeitpunkt, auch wenn ihr sie zurücknehmt), Ergebnisse mit Notizen, Lerntage, freie Tage, Abzeichen, vorzeitig geöffnete Abschnitte und der Plan für den Tag',
        ...(shareOn()
          ? [
              'Fundstücke: Pakete, deren Link oder Datei ihr geöffnet habt, wann das war und was ihr daraus übernommen habt. Höchstens 30 bleiben. Jedes könnt ihr einzeln entfernen.',
            ]
          : []),
        'Technik: welches Profil zuletzt offen war, welche Hinweise zur App ein Kind noch nicht gesehen hat, das gewählte Aussehen, der Zeitpunkt der letzten Sicherung, der Tag, an dem ihr die Erinnerung zum Installieren geschlossen habt, und die Dateien der App, damit sie ohne Internet funktioniert',
      ],
      'Ich habe keinen Zugriff auf diese Daten. Die Speicherung ist unbedingt erforderlich, damit die App das tun kann, wofür ihr sie öffnet (§ 25 Abs. 2 Nr. 2 TDDDG). Cookies setzt die App nicht.',
      'Die Daten bleiben gespeichert, bis ihr sie löscht oder der Browser sie entfernt. Ein einzelnes Profil löscht ihr in den Einstellungen der App. Alles zusammen löscht ihr in den Einstellungen des Browsers unter den Website-Daten.',
    ],
  },
  {
    title: 'Sicherungen und andere Dateien',
    blocks: [
      'Ihr könnt eine Sicherung als Datei speichern. Sie enthält alle Angaben der ausgewählten Profile und ist nicht verschlüsselt. Bei der Sicherung eines einzelnen Profils steht der Spitzname auch im Dateinamen.',
      shareOn()
        ? 'Ein Ziel oder ein ganzes Paket könnt ihr als Link oder Datei teilen. Darin stehen Klassenstufe, Fächer mit ihren Büchern, Art, Titel, Quelle und die Schritte mit Aufgaben, Beispielen und Tipps, bei einem Paket auch ungefähre Wochen und die Zahl der Tage in der Woche. Nicht darin stehen Spitzname, Schulart, genaue Termine, Wochentage und Fortschritt. Was ihr selbst in diese Texte geschrieben habt, geht mit. Der Teil der Adresse nach dem Zeichen # wird beim Öffnen nicht an den Webhoster übertragen. Wer den Link oder die Datei hat, kann den Inhalt lesen, und je nach App auch der Dienst, über den ihr sie schickt. Dort gelten dessen Datenschutzregeln. Was verschickt ist, lässt sich nicht zurückholen.'
        : 'Ein einzelnes Ziel könnt ihr als Pfad-Datei teilen. Darin stehen Fach, Klassenstufe, Titel, Quelle und die Schritte mit ihren Aufgaben, aber kein Spitzname, keine Schulart, kein Termin und kein Fortschritt.',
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
      'Die Website liegt bei Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, USA. Beim Aufruf, und später bei der Suche nach einer neuen Version, verarbeitet Cloudflare technische Daten. Dazu gehören die IP-Adresse, der Zeitpunkt, die abgerufene Datei und Angaben zu Browser und Betriebssystem.',
      'Ohne diese Daten kann die Website nicht ausgeliefert und nicht vor Angriffen geschützt werden. Darin liegt mein berechtigtes Interesse (Art. 6 Abs. 1 Buchstabe f DSGVO).',
      'Cloudflare verarbeitet die Daten in meinem Auftrag. Der Vertrag steht unter www.cloudflare.com/cloudflare-customer-dpa, die Datenschutzerklärung von Cloudflare unter www.cloudflare.com/privacypolicy.',
      'Cloudflare kann die Daten auch in den USA verarbeiten. Das Unternehmen ist nach eigenen Angaben nach dem EU-US-Datenschutzrahmen zertifiziert, für den ein Angemessenheitsbeschluss der EU-Kommission gilt. Fällt die Zertifizierung weg, gelten laut Vertrag die Standardvertragsklauseln der EU.',
      'Cloudflare speichert Protokolldaten nach eigenen Angaben für begrenzte Zeit und nennt keine feste Frist.',
      'Im Verwaltungsbereich von Cloudflare kann ich Zahlen zu den Aufrufen und Angaben zu abgewehrten Angriffen sehen. Darunter können IP-Adressen sein.',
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
