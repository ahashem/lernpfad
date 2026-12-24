/** Fails if the JavaScript of the app or of its first screen is over budget. Run after `npm run build`. */
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const FIRST_SCREEN_KB = 200;
const TOTAL_KB = 500;
const dist = new URL('../dist/', import.meta.url);

const check = (name: string, files: string[], limit: number) => {
  const bytes = files.reduce(
    (sum, file) => sum + gzipSync(readFileSync(new URL(`assets/${file}`, dist))).length,
    0,
  );
  const kb = Math.ceil(bytes / 1024);
  process.stdout.write(`JavaScript, ${name}: ${kb} KB gzipped, limit ${limit} KB.\n`);
  if (kb > limit) process.exitCode = 1;
};

const all = readdirSync(new URL('assets/', dist)).filter((file) => file.endsWith('.js'));
// Vite names the entry and everything it imports in the page. What loads later is not in there.
const page = readFileSync(new URL('index.html', dist), 'utf8');
const first = all.filter((file) => page.includes(`assets/${file}`));
if (!first.length) throw new Error('dist/index.html loads no script.');

check('first screen', first, FIRST_SCREEN_KB);
check('whole app', all, TOTAL_KB);
