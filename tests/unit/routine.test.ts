import { expect, it } from 'vitest';
import { buildProgress } from '../../src/domain/progress.ts';
import { routineRun } from '../../src/domain/routine.ts';
import { at, ctx, goal, section, step, tick } from './fixtures.ts';

const T = '2026-12-22';

it.each([
  ['a task was added today', T, [], 3],
  ['the new task was ticked since', T, [T], 4],
  ['an old task was left open on one day', T, ['2026-12-18', '2026-12-21'], 1],
  ['a task was open every day since the last edit', '2026-12-18', [], 0],
])('judges a past day by the tasks it had: %s', (_, edited, days, run) => {
  const g = goal('r', [section('A', [step('a', 1), step('b', 1)])], {
    type: 'routine',
    repeat: 'daily',
    updatedAt: at(edited),
  });
  const ticks = [
    ...['2026-12-18', '2026-12-19', '2026-12-21', T].map((d) => tick('r', 'a', 'at1', d)),
    ...days.map((d) => tick('r', 'b', 'bt1', d)),
  ];
  expect(routineRun(g, buildProgress({ ticks, ratings: [] }), ticks, ctx())).toBe(run);
});
