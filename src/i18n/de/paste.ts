/** German wording that tells topics apart from everything else in a pasted message. */
const word = (alternatives: string) => new RegExp(`(?<!\\p{L})(?:${alternatives})(?!\\p{L})`, 'iu');

const day = String.raw`\d{1,2}\.\s?(?:\d{1,2}\.|januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember)|(?:mon|diens|donners|frei|sams)tag|mittwoch|morgen`;
const people = 'eltern|kinder|klasse|schüler|schülerinnen|leute|alle|familien';

export const pasteWords = {
  /** A line that greets, says goodbye or announces the test. It is shown but does not become a step. */
  asides: [
    new RegExp(
      `^(?:hallo|hi|hey|moin|guten (?:morgen|tag|abend)|sehr geehrte|liebe[rs]? (?:${people}))(?!\\p{L})`,
      'iu',
    ),
    /^(?:lg|vg|mfg|danke|vielen dank|viel erfolg|(?:\p{L}+ ){1,2}gr(?:ü|ue)(?:ß|ss)en?)(?!\p{L})/iu,
    word('klassenarbeit|klausur|schulaufgabe|lern(?:ziel)?kontrolle|leistungskontrolle|KA'),
    word('wir schreiben|schreiben wir|mitbringen|unterschreiben|unterschrieben'),
    /(?<!\d)\d{1,2}\.\s?\d{1,2}\.\s?20\d\d/,
    new RegExp(`(?<![\\p{L}\\d])(?:${day}).*(?:arbeit|test|probe)(?!\\p{L})`, 'iu'),
    new RegExp(`(?:arbeit|test|probe)(?!\\p{L}).*(?<![\\p{L}\\d])(?:${day})`, 'iu'),
  ],
  /** "Themen: a, b, c" in one line. */
  list: /^(.*?(?<!\p{L})(?:\p{L}{0,20}themen|thema|stoff|inhalte?)(?!\p{L})[^:]{0,60}):\s*(\S.*)$/iu,
  /** Where a page or exercise number starts, with the book in front of it. */
  pages:
    /(?<!\p{L})(?:(?:im|auf|siehe)\s+)?(?:(?:AB|AH|LB|SB|arbeitsblatt|workbook|\p{L}{0,20}(?:buch|heft))[\s,:]*)?(?:S\.|seiten?|nr\.|aufg\.|aufgaben?)\s*\d/iu,
} as const;
