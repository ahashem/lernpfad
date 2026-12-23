import { APP_NAME } from '../appName.ts';

/** Sharing a goal as a link, and opening such a link. */
export const share = {
  share: {
    button: 'Als Link teilen',
    title: 'Als Link teilen',
    check: 'Das alles steht im Link. Lies es vor dem Teilen durch.',
    rights: 'Eigene Worte und Seitenangaben sind in Ordnung, abgeschriebener Buchtext nicht.',
    name: (nickname: string) =>
      `Der Spitzname „${nickname}“ steht im Text. Ändere ihn im Ziel, wenn er nicht mitgehen soll.`,
    final: 'Ein verschickter Link lässt sich nicht ändern oder zurückholen.',
    send: 'Link teilen',
    link: 'Link',
    copied: 'Der Link ist kopiert.',
    tooBig: 'Das ist zu viel für einen Link. Nimm stattdessen „Als Pfad-Datei teilen“.',
    impossible: 'Dieses Ziel lässt sich nicht teilen. Es braucht mindestens einen Schritt.',
  },
  pack: {
    title: 'Geteiltes Ziel',
    from: `Jemand hat das mit dir geteilt. Es ist kein Inhalt von ${APP_NAME} oder von eurer Schule.`,
    reading: 'Der Link wird gelesen …',
    child: 'Für wen?',
    confirm: 'Übernehmen',
    askParent: 'Zum Übernehmen hält eine erwachsene Person das Schloss kurz gedrückt.',
    newChild: 'Zuerst ein Kind einrichten',
    back: 'Nicht übernehmen',
    oldBrowser: 'Dieser Browser ist zu alt, um den Link zu öffnen. Aktualisiere ihn zuerst.',
    error: {
      size: 'Der Inhalt dieses Links ist zu groß. Es wurde nichts übernommen.',
      newer:
        'Dieser Link stammt aus einer neueren Version. Aktualisiere zuerst diese Seite. Es wurde nichts übernommen.',
      limits: 'Dieser Link enthält zu viele oder zu lange Einträge. Es wurde nichts übernommen.',
      format: `Dieser Link passt nicht zu ${APP_NAME}.`,
      json: 'Dieser Link ist beschädigt oder unvollständig. Es wurde nichts übernommen.',
      broken: 'Dieser Link ist beschädigt oder unvollständig. Es wurde nichts übernommen.',
    },
  },
} as const;
