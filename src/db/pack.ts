import { templateSections } from '../config/templates.ts';
import { linkWords } from '../i18n/de/linkWords.ts';
import { compress, expand } from './linkCoder.ts';
import { fromLines, toLines } from './linkRows.ts';
import { newId } from './newId.ts';
import { PACK_FORMAT, PACK_VERSION, packSchema, type Pack, type PackGoal } from './packSchema.ts';
import { PATH_FORMAT, PATH_VERSION } from './pathfile.ts';
import { envelope, FileError, readJson, fileText } from './files.ts';
import { parse, pathGoalSchema, type PathGoal } from './schema.ts';

/**
 * How a pack is written into a link: see linkRows.ts and linkCoder.ts. Then base64url, with dots:
 * some messengers break a link with more than 300 characters and no punctuation.
 */
const LINK_VERSION = 3;
/**
 * Messengers may cut long links, so less is sent than is opened. A link unpacks to less than a
 * file holds: unpacking takes time.
 */
const LIMITS = { sendChars: 8000, codeChars: 32_000, linkBytes: 100_000, bytes: 200_000 } as const;

/** A Pfad-Datei of earlier versions, as a pack with one goal. */
function fromPath(raw: unknown): unknown {
  const file = envelope(raw, PATH_FORMAT, PATH_VERSION);
  const { subjectKey, subjectName, grade, sections, ...goal } = parse(pathGoalSchema, file.goal);
  const filled = sections.filter((s) => s.steps.length);
  // A pack without sections would get the general steps instead.
  if (!filled.length) throw new FileError('broken');
  const key = subjectKey === 'x' ? undefined : subjectKey;
  return {
    format: PACK_FORMAT,
    version: PACK_VERSION,
    title: goal.title,
    grade,
    subjects: [
      {
        ...(subjectName ? { name: subjectName, key } : {}),
        goals: [{ ...goal, sections: filled }],
      },
    ],
  };
}

const isPath = (raw: unknown): boolean =>
  (raw as { format?: unknown } | null)?.format === PATH_FORMAT;

/** The only reader of a pack, wherever it comes from. */
export const checkPack = (raw: unknown): Pack =>
  parse(packSchema, envelope(isPath(raw) ? fromPath(raw) : raw, PACK_FORMAT, PACK_VERSION));

export const readPackFile = async (file: Blob): Promise<Pack> =>
  checkPack(await readJson(file, LIMITS.bytes));

/** The code of a pack link anywhere in a pasted text. The address in front of it is never used. */
export const linkCode = (pasted: string): string | null =>
  // Only a full part of 200 goes on behind its dot, so a word behind a full stop stays outside.
  /#\/pack\/(\d{1,3}\.(?:[\w-]{200}\.)*[\w-]+)/.exec(pasted)?.[1] ?? null;

/** The steps of a goal. One without any gets the app's general ones. */
export const sectionsOf = (goal: PackGoal): PathGoal['sections'] =>
  goal.sections ?? templateSections(goal.type, newId);

/** The goal of a pack that holds exactly one. It can be taken over like a path file. */
export function singleGoal(pack: Pack): PathGoal | null {
  const all = pack.subjects.flatMap((subject) => subject.goals.map((goal) => ({ subject, goal })));
  if (all.length !== 1) return null;
  const { subject, goal } = all[0]!;
  return {
    subjectKey: subject.key ?? 'x',
    subjectName: subject.name,
    type: goal.type,
    repeat: goal.repeat,
    typeLabel: goal.typeLabel,
    title: goal.title,
    grade: pack.grade,
    source: goal.source ?? '',
    sections: sectionsOf(goal),
  };
}

/** What the coder reads before the first byte of a pack. */
const known = (): Uint8Array =>
  new TextEncoder().encode(
    [...Object.values(linkWords.names), ...linkWords.words, linkWords.sample].join('\n'),
  );

/** Two bytes of FNV-1a. Without them a damaged link would open as nonsense. */
function checksum(bytes: Uint8Array): [number, number] {
  const hash = bytes.reduce((h, b) => Math.imul(h ^ b, 0x01000193), 0x811c9dc5);
  return [(hash >>> 8) & 255, hash & 255];
}

function encode(pack: Pack): string {
  const bytes = new TextEncoder().encode(toLines(pack));
  if (bytes.length > LIMITS.linkBytes) throw new FileError('size');
  const data = [...checksum(bytes), ...compress(bytes, known())];
  const base64 = btoa(String.fromCharCode(...data));
  const url = base64.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  return `${LINK_VERSION}.${url.replace(/.{200}(?=.)/g, '$&.')}`;
}

function unpack(data: string): unknown {
  try {
    const binary = atob(data.replaceAll('-', '+').replaceAll('_', '/'));
    const all = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const bytes = expand(all.subarray(2), known(), LIMITS.linkBytes);
    if (!bytes) throw new FileError('size');
    const [first, second] = checksum(bytes);
    if (first !== all[0] || second !== all[1]) throw new FileError('broken');
    return fromLines(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch (e) {
    throw e instanceof FileError ? e : new FileError('broken');
  }
}

/** The part of a link after `#/pack/`. It comes from a stranger: all of it is taken or nothing. */
export async function readPack(code: string): Promise<Pack> {
  if (code.length > LIMITS.codeChars) throw new FileError('size');
  const [, version, data] = /^(\d{1,3})\.([\w.-]+)$/.exec(code) ?? [];
  if (!data) throw new FileError('broken');
  if (Number(version) > LINK_VERSION) throw new FileError('newer');
  // Links of an earlier version were only ever made on the test site.
  if (Number(version) < LINK_VERSION) throw new FileError('broken');
  return checkPack(unpack(data.replaceAll('.', '')));
}

/** Throws for a pack that could not be opened again as a file. */
export function checkFile(pack: Pack): void {
  // Indented as it is saved.
  if (new Blob([fileText(pack)]).size > LIMITS.bytes) throw new FileError('size');
  checkPack(pack);
}

/** Read back before it is handed out, so nothing is sent that cannot be opened. */
export async function packLink(pack: Pack, page: string): Promise<string> {
  const code = encode(pack);
  await readPack(code);
  // The sender's address may carry a query, like a tracking number that a messenger added.
  const link = `${page.split(/[?#]/)[0]}#/pack/${code}`;
  if (link.length > LIMITS.sendChars) throw new FileError('size');
  return link;
}

/** Fields that pick from a fixed list. Nobody typed them. */
const CHOSEN = new Set(['format', 'key', 'type', 'kind', 'repeat', 'retrieved']);

/** Whether a text of the pack holds the word. Field names do not count. */
export function mentions(pack: Pack, word: string): boolean {
  if (word.length < 2) return false;
  const texts: string[] = [];
  JSON.stringify(pack, function (this: object, key, value: unknown) {
    // A step picks its kind from a list, a book's kind is typed.
    const chosen = CHOSEN.has(key) && !(key === 'kind' && !('tasks' in this));
    if (typeof value === 'string' && !chosen) texts.push(value);
    return value;
  });
  return texts.join('\n').toLowerCase().includes(word.toLowerCase());
}
