import { templateSections } from '../config/templates.ts';
import type { Goal, Profile, Subject } from '../domain/types.ts';
import { newId } from './newId.ts';
import { PACK_FORMAT, PACK_VERSION, packSchema, type Pack, type PackGoal } from './packSchema.ts';
import { exportPath, PATH_FORMAT, PATH_VERSION } from './pathfile.ts';
import { envelope, FileError, parse, pathGoalSchema, readJson, type PathGoal } from './schema.ts';

/** How a pack is written into a link: zlib, then base64url. */
const LINK_VERSION = 1;
/** Messengers may cut long links, so less is sent than is opened. */
const LIMITS = { sendChars: 8000, codeChars: 32_000, bytes: 200_000 } as const;

/** One goal in one subject. */
export function makePack(goal: Goal, subject: Subject, profile: Pick<Profile, 'grade'>): Pack {
  const { subjectKey, subjectName, grade, ...shared } = exportPath(goal, subject, profile).goal;
  return {
    format: PACK_FORMAT,
    version: PACK_VERSION,
    title: shared.title,
    grade,
    subjects: [
      {
        ...(subjectKey === 'x' ? {} : { key: subjectKey }),
        name: subjectName,
        // Homework is not part of a pack. The check before sending refuses it.
        goals: [shared as PackGoal],
      },
    ],
  };
}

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
  /#\/pack\/(\d{1,3}\.[\w-]+)/.exec(pasted)?.[1] ?? null;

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

const through = (bytes: BlobPart, transform: CompressionStream | DecompressionStream) =>
  new Blob([bytes]).stream().pipeThrough(transform);

async function encode(pack: Pack): Promise<string> {
  const zipped = through(JSON.stringify(pack), new CompressionStream('deflate'));
  const bytes = new Uint8Array(await new Response(zipped).arrayBuffer());
  const base64 = btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''));
  return `${LINK_VERSION}.${base64.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')}`;
}

/** Unpacks piece by piece and stops at the cap: a few characters can hold gigabytes. */
async function inflate(data: string): Promise<string> {
  const binary = atob(data.replaceAll('-', '+').replaceAll('_', '/'));
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  const reader = through(bytes, new DecompressionStream('deflate')).getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let text = '',
    size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.length;
    if (size > LIMITS.bytes) {
      await reader.cancel();
      throw new FileError('size');
    }
    text += decoder.decode(value, { stream: true });
  }
}

async function unpack(data: string): Promise<unknown> {
  try {
    return JSON.parse(await inflate(data));
  } catch (e) {
    throw e instanceof FileError ? e : new FileError('broken');
  }
}

/** The part of a link after `#/pack/`. It comes from a stranger: all of it is taken or nothing. */
export async function readPack(code: string): Promise<Pack> {
  if (code.length > LIMITS.codeChars) throw new FileError('size');
  const [, version, data] = /^(\d{1,3})\.([\w-]+)$/.exec(code) ?? [];
  if (!data) throw new FileError('broken');
  if (Number(version) > LINK_VERSION) throw new FileError('newer');
  return checkPack(await unpack(data));
}

/** Read back before it is handed out, so nothing is sent that cannot be opened. */
export async function packLink(pack: Pack, page: string): Promise<string> {
  const code = await encode(pack);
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
