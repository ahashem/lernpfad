/** Fails if the JavaScript of the first load is over the budget. Run after `npm run build`. */
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const LIMIT_KB = 203;
const dir = new URL('../dist/assets/', import.meta.url);
const bytes = readdirSync(dir)
  .filter((f) => f.endsWith('.js'))
  .reduce((sum, f) => sum + gzipSync(readFileSync(new URL(f, dir))).length, 0);
const kb = Math.ceil(bytes / 1024);
process.stdout.write(`JavaScript on first load: ${kb} KB gzipped, limit ${LIMIT_KB} KB.\n`);
if (kb > LIMIT_KB) process.exitCode = 1;
