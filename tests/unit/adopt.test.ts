import { expect, it } from 'vitest';
import { adoptPack, hasAlready, ownSubject, type Part } from '../../src/db/adopt.ts';
import { exportBackup, restoreBackup } from '../../src/db/backup.ts';
import { checkPack } from '../../src/db/pack.ts';
import type { ProfileData } from '../../src/domain/types.ts';
import { shareDays } from '../../src/domain/adopt.ts';
import { isGoalLocked } from '../../src/domain/unlock.ts';
import { xpOf } from '../../src/domain/xp.ts';
import { data, goal, section, step, tick } from './fixtures.ts';
import { halfYear } from './halfYear.ts';

const pack = checkPack(halfYear);
const load = async () => (await exportBackup(['p'])).profiles[0]!;
const start = (over: Partial<ProfileData>) =>
  restoreBackup([data({ subjects: [], ...over })], () => 'replace');
/** Everything, into the subjects that the screen would preselect. */
const all = ({ subjects }: ProfileData): Part[] =>
  pack.subjects.map((entry) => ({
    entry,
    subjectId: ownSubject(subjects, entry)?.id ?? null,
    goals: entry.goals.map((goal) => ({ goal })),
  }));
const MONDAY = '2026-08-24';

it('gives a new child six subjects, resting tests and five routines, without XP', async () => {
  await start({});
  await adoptPack('p', all(await load()), MONDAY);
  const d = await load();
  expect(d.subjects.map((s) => s.key)).toEqual(['de', 'ma', 'en', 'la', 'nawi', 'gewi']);
  const tests = d.goals.filter((g) => g.type !== 'routine');
  expect([tests.length, d.goals.length - tests.length]).toEqual([27, 5]);
  expect(tests.every((g) => g.locked && g.date === null)).toBe(true);
  expect(tests.filter((g) => !isGoalLocked(g, MONDAY))).toHaveLength(2);
  expect(xpOf(d)).toBe(0);
});
const none = [0, 0, 0, 0, 0, 0, 0];
const wish = (perWeek: number) => ({ perWeek, picked: undefined, off: false });
const half = [wish(2), wish(3), wish(4)];
it.each([
  [
    'spread over an empty week',
    none,
    [
      [0, 2],
      [1, 3, 4],
      [0, 1, 2, 4],
    ],
  ],
  ['on what a full Monday to Wednesday leaves', [2, 2, 2, 0, 0, 0, 0], [[3, 4], [3, 4], []]],
])('puts routines %s', (_, load, days) => {
  expect(shareDays(load, half, 2).map((x) => x.days)).toEqual(days);
});
it('counts the days a family chose before it proposes any', () => {
  const chosen = { ...wish(2), picked: [0, 1] };
  const [first, second] = shareDays(none, [wish(5), chosen], 1);
  expect([first!.days, second!.days, first!.blocked[0]]).toEqual([[2, 3, 4], [0, 1], 'full']);
});
it('doubles nothing, brings a subject back and keeps what was there', async () => {
  const [sub] = data().subjects;
  const mine = goal('g', [section('A', [step('s')])], {
    subjectId: 'ma',
    title: 'klassenarbeit 1: große zahlen',
  });
  const subjects = [
    { ...sub!, id: 'ma', key: 'ma', name: 'Mathe' },
    { ...sub!, id: 'la', key: 'x-1', name: 'latein ', archived: true },
  ];
  await start({ subjects, goals: [mine], ticks: [tick('g', 's', 's-t0')] });
  const before = await load();
  await adoptPack('p', all(before), MONDAY);
  const d = await load();
  expect(d.subjects.map((s) => s.name.trim())).toHaveLength(6);
  expect(d.subjects.find((s) => s.id === 'la')!.archived).toBe(false);
  expect(d.goals).toHaveLength(32);
  expect(d.goals.find((g) => g.id === 'g')).toEqual(before.goals[0]);
  expect([d.ticks, xpOf(d)]).toEqual([before.ticks, xpOf(before)]);
  const taken = pack.subjects[1]!.goals.every((g) => hasAlready(d.goals, 'ma', g));
  expect(taken).toBe(true);
  await adoptPack('p', all(d), MONDAY);
  expect(await load()).toEqual(d);
});
it('leaves nothing behind when saving fails halfway', async () => {
  await start({});
  const parts = all(await load());
  const last = parts.at(-1)!;
  last.goals = [...last.goals, { goal: { ...last.goals[0]!.goal, title: 'x'.repeat(501) } }];
  await expect(adoptPack('p', parts, MONDAY)).rejects.toThrow();
  const d = await load();
  expect([d.subjects, d.goals]).toEqual([[], []]);
});
