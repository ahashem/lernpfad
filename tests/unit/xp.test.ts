import { expect, it } from 'vitest';
import type { Level, ProfileData } from '../../src/domain/types.ts';
import { levelInfo, xpOf, xpOfNextTick } from '../../src/domain/xp.ts';
import { data, goal, rate, tick } from './fixtures.ts';

it('gives 5 per tick and 5 once per rated step, whatever the face', () => {
  for (const level of [1, 2, 3, 4] as Level[])
    expect(xpOf(data({ ratings: [rate('g', 's', level)] }))).toBe(5);
  expect(
    xpOf(
      data({
        ticks: [tick('g', 's', 'a'), tick('g', 's', 'b')],
        ratings: [rate('g', 's', 1), rate('g', 's', 4), rate('g', 's2', 2)],
      }),
    ),
  ).toBe(20);
});
it('computes levels and stays at the last rank', () => {
  expect(levelInfo(0)).toEqual({ level: 1, rank: 0, into: 0, toNext: 150 });
  expect(levelInfo(149).level).toBe(1);
  expect(levelInfo(150)).toEqual({ level: 2, rank: 1, into: 0, toNext: 150 });
  expect(levelInfo(150 * 7).rank).toBe(7);
  expect(levelInfo(150 * 50)).toMatchObject({ level: 51, rank: 7 });
});

it('gives at most 15 a day for all routines without a subject, and the full 5 for learning', () => {
  const on = (day: string, goals: string[]) => goals.map((g, i) => tick(g, 's', `t${i}`, day));
  const habit = { repeat: 'daily', subjectId: undefined } as const;
  const habits = [goal('r1', [], habit), goal('r2', [], habit)];
  const maths = goal('g', [], { type: 'routine', repeat: 'daily' });
  const d = (ticks: ProfileData['ticks']) => data({ goals: [...habits, maths], ticks });
  const five = ['r1', 'r1', 'r1', 'r2', 'r2'];
  expect(xpOf(d(on('2026-12-28', [...five, 'g', 'g'])))).toBe(25);
  expect(xpOf(d([...on('2026-12-28', five), ...on('2026-12-29', ['r1'])]))).toBe(20);
  expect(xpOf(d(on('2026-12-27', five)))).toBe(25); // before the limit
  const next = (id: string) => xpOfNextTick(d(on('2026-12-28', five)), id, '2026-12-28');
  expect([next('r2'), next('g')]).toEqual([0, 5]);
});
