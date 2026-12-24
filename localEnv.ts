import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

// Imported before site.config.ts and the flags, which read process.env as they load.
// Not Vite's loadEnv: it also applies NODE_ENV from the file, whatever prefix it is given.
const file = new URL('.env', import.meta.url);
const values = existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {};
for (const [name, value] of Object.entries(values))
  if (name.startsWith('LERNPFAD_')) process.env[name] ??= value;
