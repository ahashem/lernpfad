import { expect, it } from 'vitest';
import { convertLegacy } from '../../src/db/legacy.ts';
import { legacyTaskId, legacyXp, readLegacy } from '../../src/db/legacyFile.ts';
import { ctx, data } from './fixtures.ts';

const old = {
  goals: {
    ka1: {
      sub: 'ma',
      type: 'ka',
      title: 'Test 1',
      date: '2027-01-20',
      ms: [{ id: 'm1', t: 'One', steps: [{ id: 's1', t: 'Step', tasks: ['Task A', 'Task B'] }] }],
    },
    rt1: {
      sub: 'la',
      type: 'rt',
      daily: true,
      ms: [{ id: 'm1', steps: [{ id: 'r1', t: 'Words', tasks: ['Daily'] }] }],
    },
  },
  prog: {
    ka1: {
      s1: { done: { [legacyTaskId('Task A')]: '2026-12-20', gone: 1 }, lvl: 4, first: 1, at: 5 },
      lost: { lvl: 2, at: 7 },
    },
    rt1: {
      r1: {
        done: {
          [`${legacyTaskId('Daily')}@2026-12-20`]: 1,
          [`${legacyTaskId('Daily')}@2026-12-21`]: 1,
        },
      },
    },
    deleted: { x: { done: { y: 1 } } },
  },
  meta: { days: ['2026-12-20', '2026-12-21'], badges: ['first', 'unknown'] },
  res: { ka1: { ms: { m1: 2 }, at: 9 } },
};
const convert = async () => {
  const file = await readLegacy(new Blob([JSON.stringify(old)]));
  return { file, result: convertLegacy(file, data(), ctx()) };
};

it('keeps exactly the XP of the old page, also for tasks and goals that are gone', async () => {
  const { file, result } = await convert();
  expect(legacyXp(file)).toBe(35);
  expect(result.xp).toBe(35);
  expect(result.orphans).toBe(2);
});
it('keeps routines daily and other goals once', async () => {
  const { data: d } = (await convert()).result;
  expect(d.goals.map((g) => g.repeat)).toEqual(['once', 'daily', 'once']);
  expect(d.ticks.filter((x) => x.stepId === 'r1').map((x) => x.day)).toEqual(old.meta.days);
});
it('keeps ratings, learning days, known badges and results', async () => {
  const { data: d } = (await convert()).result;
  expect(d.ratings.map((r) => r.level)).toEqual([1, 4, 2]);
  expect(d.learnDays.map((l) => l.day)).toEqual(old.meta.days);
  expect(d.earned.map((e) => e.badgeId)).toContain('first-rating');
  expect(d.results.map((r) => r.outcome)).toEqual([2]);
});
