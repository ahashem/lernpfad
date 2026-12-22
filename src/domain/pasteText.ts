import { pasteWords } from '../i18n/index.ts';

/** `exact` rows use the app's own format, `pages` belong to the topic above them. */
export interface Row {
  kind: 'section' | 'exact' | 'topic' | 'pages' | 'aside';
  text: string;
  pages?: string;
  /** Index in `pasteLines`. */
  line: number;
}

/** Longer lines stay as they are: searching them for patterns could freeze the page. */
const MAX_LINE = 1000;
/** Phones copy a chat line as "[date, time] Name:", exported chats have "date, time - Name:". */
const CHAT_HEADER =
  /^\s*(?:\[[^\]]{0,30}\d:\d\d[^\]]{0,30}\]|\d{1,2}\.\d{1,2}\.\d{2,4},? \d{1,2}:\d\d [-–])\s*[^:]{1,60}:\s*/;
const BULLET = /^(?:[-–—*•·▪◦‣☐□○✓✔]|\d{1,2}\)|[a-z]\))\s+/u;
const NUMBER = /^(\d{1,2})\.\s+/;
const BOXES = /(?:[\s☐☑□○◯☺☹🙂😐🙁]|\uFE0F)+$/u;
const RATING = /(?:\s+(?:\+{1,3}|[-–]{1,3}|o)){2,}$/;
const SENTENCE_END = /(?<=\p{L}{5}|\))[.!](?:\s+(?=\p{Lu})|$)/u;
const COMMA_OUTSIDE_BRACKETS = /[,;]\s*(?![^(]*\))/;
const ONLY_NUMBERS = /^\d[\d\s+–-]*[a-z]?$/;

const isExact = (line: string) => line.includes('|') || /^#(\s|$)/.test(line);
const isPages = (text: string) => text.search(pasteWords.pages) === 0;
const isBalanced = (text: string) => text.split('(').length === text.split(')').length;

/** Turns "Themen: a, b, S. 3" into a heading and one bullet per topic. */
function splitList(line: string): string[] {
  if (line.length > MAX_LINE || isExact(line) || BULLET.test(line)) return [line];
  const [, head, rest] = pasteWords.list.exec(line) ?? [];
  if (!head || !rest) return [line];
  const [list = '', ...after] = rest.split(SENTENCE_END).filter(Boolean);
  const topics: string[] = [];
  for (const part of list.split(COMMA_OUTSIDE_BRACKETS).filter(Boolean)) {
    if (topics.length && (isPages(part) || ONLY_NUMBERS.test(part)))
      topics.push(`${topics.pop()}, ${part}`);
    else topics.push(part);
  }
  return [`${head}:`, ...topics.map((x) => `- ${x}`), ...after];
}

const pasteLines = (text: string): string[] =>
  text.split(/\r?\n/).flatMap((line) => splitList(line.replace(CHAT_HEADER, '').trim()));

/** Only neighbours that count up are numbering. "2. Weltkrieg" on its own keeps its number. */
function numberedLines(lines: readonly string[]): Set<number> {
  const found = new Set<number>();
  let last = { index: -1, value: NaN };
  lines.forEach((line, index) => {
    if (!line || isPages(line)) return;
    const value = Number(NUMBER.exec(line)?.[1] ?? NaN);
    if (value === last.value + 1) found.add(last.index).add(index);
    last = { index, value };
  });
  return found;
}

/** Moves page numbers at the end of a topic out of its title. No word is added or lost. */
function splitPages(text: string): { text: string; pages?: string } {
  const at = text.search(pasteWords.pages);
  if (at <= 0) return { text };
  const before = text.slice(0, at),
    inBrackets = /\(\s*$/.test(before) && text.endsWith(')');
  const title = before.replace(/[\s(,:;–-]+$/, ''),
    pages = inBrackets ? text.slice(at, -1) : text.slice(at);
  return title && isBalanced(title) && isBalanced(pages) ? { text: title, pages } : { text };
}

function readLine(line: string, isNumbered: boolean): Omit<Row, 'line'> {
  const bare = line.replace(isNumbered ? NUMBER : BULLET, ''),
    text = bare.replace(BOXES, '').replace(RATING, '').replace(/\s+/g, ' ');
  if (bare === line && pasteWords.asides.some((x) => x.test(text))) return { kind: 'aside', text };
  if (text.endsWith(':')) return { kind: 'section', text: text.slice(0, -1) };
  return isPages(text) ? { kind: 'pages', text } : { kind: 'topic', ...splitPages(text) };
}

/** Reads any pasted text line by line. Blank lines and lines without a letter or digit give no row. */
export function readPaste(text: string): Row[] {
  const lines = pasteLines(text),
    numbered = numberedLines(lines);
  return lines.flatMap((line, index): Row[] => {
    if (isExact(line)) return [{ kind: 'exact', text: line, line: index }];
    if (line.length > MAX_LINE) return [{ kind: 'topic', text: line, line: index }];
    if (!/[\p{L}\d]/u.test(line)) return [];
    return [{ ...readLine(line, numbered.has(index)), line: index }];
  });
}

/** Turns a line that was left out into a step: a bar means "take this line as it is". */
export const takeLine = (text: string, line: number): string =>
  pasteLines(text)
    .map((x, i) => (i === line ? `${x} |` : x))
    .join('\n');
