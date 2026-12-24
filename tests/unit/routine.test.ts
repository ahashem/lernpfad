import { expect, it } from 'vitest';
import muslim from '../../public/packs/muslim.json';
import routines from '../../public/packs/routines.json';
import { checkPack } from '../../src/db/pack.ts';
import { buildProgress } from '../../src/domain/progress.ts';
import { routineDays, routineRun } from '../../src/domain/routine.ts';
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

it.each([
  ['several tasks also on a full day', [0, 1, 2], 2, [0, 2]],
  ['a single task only where the week plan has room', [0, 1, 2], 1, [2]],
  ['a routine for every day all of them', [0, 1, 2, 3, 4, 5, 6], 1, [0, 1, 2, 3, 4, 5, 6]],
])('gives %s', (_, picked, tasks, days) => {
  const blocked = ['full', 'free', null, null, null, null, null] as const;
  expect(routineDays(picked, tasks, blocked).days).toEqual(days);
});

it('ships only daily routines that pass the pack rules and belong to no subject', () => {
  for (const { days, pack } of [...routines, ...muslim] as typeof routines) {
    const { type, repeat, perWeek } = checkPack(pack).subjects[0]!.goals[0]!;
    expect([type, repeat, perWeek]).toEqual(['routine', 'daily', days?.length]);
    expect([checkPack(pack), checkPack(pack).subjects[0]!.name]).toEqual([pack, undefined]);
  }
});
