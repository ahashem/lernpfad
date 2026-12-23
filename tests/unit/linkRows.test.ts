import { expect, it } from 'vitest';
import { checkPack, readPack } from '../../src/db/pack.ts';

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
  '2.4rmjFLHuyfQQYKf1_rlKWuUhz4ItwMuJZfxX_4QG4-3ZDr0jV9vtm9NBn5MXsAUKQsN99X7-el86CFGmWiheIY3f9bqs2ByprJjIFWjD7GKxBelz57q4dY1lkouXc4ChcW5RMQgGLktDRCcPikSw0wDuPYau2B7-pIbPPFSCzmckjzc6LlFSm8135EOEJ9RpSxRssffS9wpj4jsQInSpq6lvNCCgFWa0tc-eSWpuYIVLFY3Wb_Qj9Pc9lI6qwZFFT22951twqTl1jMKdbE2YqcOGF4sP7S_x5Vb9S2geqzM';
it('keeps every kind of entry and foreign text in a link that was sent before', async () => {
  expect(await readPack(SENT)).toEqual(mixed);
});
