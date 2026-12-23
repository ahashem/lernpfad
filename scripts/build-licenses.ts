/**
 * Writes dist/third-party-licenses.txt: the license and notice files of every library in the build.
 * Run after `vite build`.
 */
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const dist = new URL('dist/', root);
const read = (url: URL) => readFileSync(url, 'utf8');

// Vite lists the packages in the app's chunks. Workbox builds the service worker apart from them,
// so its packages are found by the version markers in its output.
const bundled = JSON.parse(read(new URL('.vite/license.json', dist))) as {
  name: string;
  version: string;
}[];
const workers = readdirSync(dist).filter((file) => /^(sw|workbox-\w+)\.js$/.test(file));
const workbox = workers.flatMap((file) =>
  Array.from(read(new URL(file, dist)).matchAll(/workbox:([a-z-]+):/g), (m) => `workbox-${m[1]}`),
);
if (!workbox.length) throw new Error('No Workbox package found in the service worker.');

const names = [...new Set([...bundled.map((entry) => entry.name), ...workbox])].sort();
const sections = names.map((name) => {
  const dir = new URL(`node_modules/${name}/`, root);
  const { version, license } = JSON.parse(read(new URL('package.json', dir))) as {
    version: string;
    license: string;
  };
  if (bundled.some((entry) => entry.name === name && entry.version !== version))
    throw new Error(`${name}: the build holds another version than node_modules/${name}.`);
  const files = readdirSync(dir)
    .filter((file) => /^(licen[cs]e|copying|notice)/i.test(file))
    .sort();
  if (!files.some((file) => !/^notice/i.test(file))) throw new Error(`${name}: no license file.`);
  const texts = files.map((file) => read(new URL(file, dir)).trim());
  return [`${name} ${version} (${license})`, ...texts].join('\n\n');
});

const intro = 'This app includes the following libraries. Each keeps its own license.';
const rule = `\n\n${'-'.repeat(80)}\n\n`;
writeFileSync(new URL('third-party-licenses.txt', dist), [intro, ...sections].join(rule) + '\n');
rmSync(new URL('.vite/', dist), { recursive: true });
