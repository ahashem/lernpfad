/**
 * Writes the JSON Schemas of the file formats to public/schemas/, from the rules the app reads them with:
 *
 *   npm run schemas             writes new schemas and drafts
 *   npm run schemas -- --check  fails if a file differs from the code
 *
 * A published file never changes. A changed format gets a new version, and the old file stays.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { z } from 'zod';
import { BACKUP_FORMAT, BACKUP_VERSION, type Backup } from '../src/db/backup.ts';
import { PACK_FORMAT, PACK_VERSION, type Pack } from '../src/db/pack.ts';
import { LIMITS, pathGoalSchema, profileDataSchema } from '../src/db/schema.ts';

const SITE = 'https://tagesetappe.de/schemas/';
const OUT = new URL('../public/schemas/', import.meta.url);
/** Starts the $comment of a file that may still be overwritten. */
const DRAFT = 'Draft';

const formats = [
  {
    name: `pack-v${PACK_VERSION}`,
    title: 'Tagesetappe pack',
    description:
      'The JSON inside a shared link. Not expressed here: a pack needs at least one step, and the link has its own size limit.',
    // Remove once LERNPFAD_SHARE is switched on for families.
    draft: true,
    schema: z.object({
      format: z.literal(PACK_FORMAT),
      version: z.literal(PACK_VERSION),
      title: z.string().max(LIMITS.text),
      // The app opens one goal and refuses a pack with more.
      goals: z.array(pathGoalSchema).length(1),
    }) satisfies z.ZodType<Pack>,
  },
  {
    name: `backup-v${BACKUP_VERSION}`,
    title: 'Tagesetappe backup',
    description: `A backup file of at most ${LIMITS.backupBytes} bytes. Not expressed here: IDs are unique, every reference points to a record of the same profile, and archived entries are counted apart from the others.`,
    draft: false,
    schema: z.object({
      format: z.literal(BACKUP_FORMAT),
      version: z.literal(BACKUP_VERSION),
      exportedAt: z.number().nonnegative(),
      profiles: z.array(profileDataSchema).max(LIMITS.profiles),
    }) satisfies z.ZodType<Backup>,
  },
];

const checkOnly = process.argv.includes('--check');
mkdirSync(OUT, { recursive: true });
for (const { name, title, description, draft, schema } of formats) {
  const file = new URL(`${name}.json`, OUT);
  const { $schema, ...rules } = z.toJSONSchema(schema, { io: 'input' });
  const next: unknown = JSON.parse(
    JSON.stringify({
      $schema,
      $id: `${SITE}${name}.json`,
      title,
      description,
      ...(draft ? { $comment: `${DRAFT}: this version may still change.` } : {}),
      ...rules,
    }),
  );
  const old = existsSync(file)
    ? (JSON.parse(readFileSync(file, 'utf8')) as { $comment?: string })
    : undefined;
  if (isDeepStrictEqual(old, next)) continue;
  const published = old && !old.$comment?.startsWith(DRAFT);
  if (checkOnly || published) {
    process.stderr.write(
      `public/schemas/${name}.json does not match the code. ${
        published
          ? 'It is published: if an older app would lose or misread something, raise the version. Only for a harmless optional field, delete the file and run "npm run schemas".'
          : 'Run "npm run schemas".'
      }\n`,
    );
    process.exitCode = 1;
  } else writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`);
}
