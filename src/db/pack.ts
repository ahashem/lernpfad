import { z } from 'zod';
import type { Goal, Profile, Subject } from '../domain/types.ts';
import { checkPathGoal, exportPath } from './pathfile.ts';
import { envelope, FileError, parse, type PathGoal } from './schema.ts';

const PACK_FORMAT = 'tagesetappe-pack';
/** Goes up whenever an older app would lose or misread something. */
const PACK_VERSION = 1;
/** How a pack is written into a link: zlib, then base64url. */
const LINK_VERSION = 1;
/** Messengers may cut long links, so less is sent than is opened. */
const LIMITS = { sendChars: 8000, codeChars: 32_000, bytes: 200_000 } as const;

export interface Pack {
  format: typeof PACK_FORMAT;
  version: typeof PACK_VERSION;
  title: string;
  goals: PathGoal[];
}
const envelopeSchema = z.object({ goals: z.array(z.unknown()).min(1) });

export function makePack(goal: Goal, subject: Subject, profile: Pick<Profile, 'grade'>): Pack {
  const shared = exportPath(goal, subject, profile).goal;
  return { format: PACK_FORMAT, version: PACK_VERSION, title: shared.title, goals: [shared] };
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
export async function readPack(code: string): Promise<PathGoal> {
  if (code.length > LIMITS.codeChars) throw new FileError('size');
  const [, version, data] = /^(\d{1,3})\.([\w-]+)$/.exec(code) ?? [];
  if (!data) throw new FileError('broken');
  if (Number(version) > LINK_VERSION) throw new FileError('newer');
  const o = envelope(await unpack(data), PACK_FORMAT, PACK_VERSION);
  const { goals } = parse(envelopeSchema, o);
  // A later app may send several goals. This one opens one and must not take a part.
  if (goals.length > 1) throw new FileError('newer');
  return checkPathGoal(goals[0]);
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

/** Settings that pick from a fixed list. Nobody typed them. */
const CHOSEN = new Set(['subjectKey', 'type', 'kind', 'repeat']);

/** Whether a text of the goal holds the word. Field names do not count. */
export function mentions(goal: PathGoal, word: string): boolean {
  if (word.length < 2) return false;
  const texts: string[] = [];
  JSON.stringify(goal, (key, value: unknown) => {
    if (typeof value === 'string' && !CHOSEN.has(key)) texts.push(value);
    return value;
  });
  return texts.join('\n').toLowerCase().includes(word.toLowerCase());
}
