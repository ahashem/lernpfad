import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';
import { templateSections } from '../../src/config/templates.ts';
import { compress } from '../../src/db/linkCoder.ts';
import { checkPack, linkCode, packLink, readPack, sectionsOf } from '../../src/db/pack.ts';
import { linkWords } from '../../src/i18n/de/linkWords.ts';

/** Every kind of goal, step and repeat, and texts that the word list does not hold. */
const task = { text: 'Ğ ş ı 🚀', book: 'اللغة العربية', minutes: 5 };
const kinds = (['learn', 'mock', 'review'] as const).map((kind) => ({
  kind,
  title: `Türkçe 👨‍👩‍👧 ${kind}`,
  hint: 'İpucu',
  example: '例',
  hidden: kind === 'mock',
  tasks: [task],
}));
const mixed = checkPack({
  format: 'tagesetappe-pack',
  version: 1,
  title: 'Klasse 10',
  grade: 10,
  subjects: [
    {
      name: 'Türkçe',
      books: [{ title: task.book }],
      goals: (['exam', 'vocab', 'test', 'project', 'routine'] as const).map((type, i) => ({
        type,
        typeLabel: 'Ödev',
        title: `Ελληνικά ${type}`,
        week: 9 - i,
        repeat: (['once', 'daily', 'weekly'] as const)[i % 3],
        perWeek: 2,
        source: 'https://example.org/ü',
        sections: [{ title: 'Στοχαστική', steps: kinds }],
      })),
    },
  ],
});
const SENT =
  '3.6X-jFLHuxzQYHXAGKiGuE3-See7EopVHDNcEIylFPGaVDvXGgj-4UH__kyVjOOIKja17-0VpCfJSucS_jl2_Sv6J7zx4INf_dLX3ZP--Vo1tBqW3FmUBVP6xM9NfFfsR_GdTay5_t-5MkuhxlhfoRRTH_bxRvUi60VpRxY-9YP0LhDw74JH2vqZ0ZPmDyZdhTzZnaLxG.V4oN3E3owhrPHeqGeUMU4i5RApwwD-JQZKMr_bg51fh9E3jABlMaEstc92vhH5nlOsl0_STsyhtm59Ng-ZyU9u7AIm3rTolm7n9_GIJYbg';
it('keeps every kind of entry and foreign text in a link that was sent before', async () => {
  expect(await readPack(SENT)).toEqual(mixed);
});

it('reads the words that a sent link left out of its titles', async () => {
  const read = await readPack('3.xwyjC8q4rAorhn0gpJjaYJtJ8qpJThcTp5vJF_1Vec78LbDg');
  expect(read.subjects[0]!.goals.map((g) => g.title)).toEqual([
    'Klassenarbeit 1',
    'Klausur 2: Ä',
    'Lernkontrolle: B',
    'Vokabeltest 1',
    'Test 1',
    'Referat 1',
    '15 Minuten lesen',
  ]);
});

/** A link as anybody can make one, from lines of their own. */
function madeUp(lines: string): string {
  const bytes = new TextEncoder().encode(lines);
  const hash = bytes.reduce((h, b) => Math.imul(h ^ b, 0x01000193), 0x811c9dc5);
  const { names, words, sample } = linkWords;
  const primer = new TextEncoder().encode([...Object.values(names), ...words, sample].join('\n'));
  const data = [(hash >>> 8) & 255, hash & 255, ...compress(bytes, primer)];
  return `3.${Buffer.from(data).toString('base64url')}`;
}

it('refuses a run of goals that brings more than a title and a week', async () => {
  const run = (more: string) => madeUp(`["T"]\n#ma\n[6,[3,1],1${more}]`);
  await expect(readPack(run(''))).resolves.toBeDefined();
  await expect(readPack(run(',null,null,null,null,[[0,[0]]]'))).rejects.toThrow('broken');
});

/** The app's general steps, written out as a sender's goal holds them. */
const standard = (type: Parameters<typeof templateSections>[0]) =>
  templateSections(type, () => '').map(({ title, steps }) => ({
    title,
    steps: steps.map((x) => ({ title: x.title, kind: x.kind, tasks: [{ text: x.title }] })),
  }));
const sent = async (goals: object[]) => {
  const pack = checkPack({
    format: 'tagesetappe-pack',
    version: 1,
    title: 'Halbjahr',
    subjects: [{ key: 'en', name: 'Englisch', books: [{ title: 'Access 1' }], goals }, { goals }],
  });
  return { pack, read: await readPack(linkCode(await packLink(pack, ''))!) };
};

it('gives back every title, week and routine that a link writes shorter', async () => {
  const routine = (title: string, minutes?: number) => ({
    type: 'routine',
    title,
    repeat: 'daily',
    sections: [{ title, steps: [{ title, tasks: [{ text: title, minutes }] }] }],
  });
  const vocab = (n: number, week: number) => ({ type: 'vocab', title: `Vokabeltest ${n}`, week });
  const { pack, read } = await sent([
    { type: 'exam', title: 'Klassenarbeit 1: Brüche', week: 9 },
    { type: 'exam', title: 'Klausur 2', week: 3 },
    { type: 'exam', title: 'Klassenarbeit 7: außer der Reihe' },
    { type: 'test', title: 'Test: Messen' },
    ...[1, 2, 3, 4].map((n) => vocab(n, 2 * n)),
    vocab(5, 30),
    vocab(6, 29),
    vocab(7, 28),
    { type: 'project', title: 'Zeile 1\nZeile 2 | #[' },
    { type: 'exam', title: 'Klassenarbeit: \u2028', week: 2 },
    routine('Lesen\u2029'),
    routine('15 Minuten lesen', 15),
    routine('10 Minuten Vokabeln', 20),
    routine('Ranzen packen'),
    routine('Kopfrechnen', 5),
  ]);
  expect(read).toEqual(pack);
});

it("leaves out the app's standard steps and sends edited ones", async () => {
  const edited = standard('exam');
  edited[0]!.steps[0]!.title = 'Eigener Schritt';
  const { read } = await sent([
    { type: 'exam', title: 'A', sections: standard('exam') },
    { type: 'exam', title: 'B', sections: edited },
  ]);
  const [untouched, changed] = read.subjects[0]!.goals;
  expect(untouched!.sections).toBeUndefined();
  expect(sectionsOf(untouched!).map((s) => s.title)).toEqual(standard('exam').map((s) => s.title));
  expect(changed!.sections![0]!.steps[0]!.title).toBe('Eigener Schritt');
});

/**
 * A link leaves these steps out, so a link already sent would open with whatever replaces them.
 * Whoever changes them decides: a new link version that keeps the old ones, or a new value here.
 */
it('notices a change of the standard steps that sent links leave out', () => {
  const types = ['exam', 'vocab', 'test', 'project'] as const;
  const all = JSON.stringify(types.map((type) => templateSections(type, () => '')));
  expect(createHash('sha256').update(all).digest('hex').slice(0, 16)).toBe('45bc0af0391c89f2');
});
