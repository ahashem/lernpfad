/**
 * Writes the JSON Schemas of the file formats to public/schemas/, from the rules the app reads them with:
 *
 *   npm run schemas             writes new schemas
 *   npm run schemas -- --check  fails if a file differs from the code
 *
 * A published file never changes. A changed format gets a new version, and the old file stays.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import * as z from 'zod/mini';
import { BACKUP_FORMAT, BACKUP_VERSION, type Backup } from '../src/db/backup.ts';
import { LIMITS, profileDataSchema } from '../src/db/schema.ts';

const SITE = 'https://tagesetappe.de/schemas/';
const OUT = new URL('../public/schemas/', import.meta.url);

const formats = [
  {
    name: `backup-v${BACKUP_VERSION}`,
    title: 'Tagesetappe backup',
    description: `A backup file of at most ${LIMITS.backupBytes} bytes. Not expressed here: IDs are unique, every reference points to a record of the same profile, and archived entries are counted apart from the others.`,
    schema: z.object({
      format: z.literal(BACKUP_FORMAT),
      version: z.literal(BACKUP_VERSION),
      exportedAt: z.number().check(z.nonnegative()),
      profiles: z.array(profileDataSchema).check(z.maxLength(LIMITS.profiles)),
    }) satisfies z.ZodMiniType<Backup>,
  },
];

const checkOnly = process.argv.includes('--check');
mkdirSync(OUT, { recursive: true });
for (const { name, title, description, schema } of formats) {
  const file = new URL(`${name}.json`, OUT);
  const { $schema, ...rules } = z.toJSONSchema(schema, { io: 'input' });
  const next: unknown = JSON.parse(
    JSON.stringify({
      $schema,
      $id: `${SITE}${name}.json`,
      title,
      description,
      ...rules,
    }),
  );
  const published = existsSync(file);
  if (published && isDeepStrictEqual(JSON.parse(readFileSync(file, 'utf8')), next)) continue;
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
