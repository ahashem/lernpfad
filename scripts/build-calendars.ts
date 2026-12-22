/**
 * Turns official calendar files (.ics) into the files the app reads:
 *
 *   npm run calendars -- DE-BB 2026-27 "Source as shown to parents" holidays.ics public-holidays.ics
 *
 * Writes public/calendars/DE-BB/2026-27.json and updates index.json.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { addDays, isDay, schoolYearOf, toDay } from '../src/domain/dates.ts';

interface Holiday {
  name: string;
  from: string;
  to: string;
}
const OUT = new URL('../public/calendars/', import.meta.url);

function readIcs(file: string): Holiday[] {
  // Long lines are folded: the rest follows on a new line that starts with a space.
  const text = readFileSync(file, 'utf8').replace(/\r?\n[ \t]/g, '');
  const events = text.split('BEGIN:VEVENT').slice(1);
  if (!events.length) throw new Error(`${file}: no events found`);
  return events.map((event) => {
    const value = (key: string) =>
      event.match(new RegExp(`^${key}[^:\\n]*:(.*)$`, 'm'))?.[1]?.trim();
    const day = (key: string) => value(key)?.replace(/^(\d{4})(\d{2})(\d{2}).*$/, '$1-$2-$3');
    const name = value('SUMMARY')?.replace(/\\([,;\\])/g, '$1'),
      from = day('DTSTART'),
      end = day('DTEND');
    // In whole-day events the end is the first day after the event.
    const to = end && from && end > from ? addDays(end, -1) : from;
    if (!name || !isDay(from) || !isDay(to)) throw new Error(`${file}: cannot read event ${event}`);
    return { name, from, to };
  });
}

const [region, schoolYear, source, ...files] = process.argv.slice(2);
if (!region || !/^DE-[A-Z]{2}$/.test(region) || !schoolYear || !source || !files.length)
  throw new Error('Usage: npm run calendars -- DE-BB 2026-27 "source" file.ics [more.ics]');

const holidays = files
  .flatMap(readIcs)
  // Summer holidays belong to both school years they touch.
  .filter((h) => schoolYearOf(h.from) === schoolYear || schoolYearOf(h.to) === schoolYear)
  .sort((a, b) => a.from.localeCompare(b.from));
if (!holidays.length) throw new Error(`No holidays in ${schoolYear}. Written like 2026-27?`);

const write = (path: string, content: unknown) =>
  writeFileSync(new URL(path, OUT), `${JSON.stringify(content, null, 2)}\n`);
mkdirSync(new URL(`${region}/`, OUT), { recursive: true });
write(`${region}/${schoolYear}.json`, {
  region,
  schoolYear,
  source,
  retrieved: toDay(new Date()),
  holidays,
});
const index = JSON.parse(readFileSync(new URL('index.json', OUT), 'utf8')) as Record<
  string,
  string[]
>;
index[region] = [...new Set([...(index[region] ?? []), schoolYear])].sort();
write('index.json', index);
process.stdout.write(
  `${region} ${schoolYear}\n${holidays.map((h) => `${h.from} to ${h.to}  ${h.name}`).join('\n')}\n`,
);
