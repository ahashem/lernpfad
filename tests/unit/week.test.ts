import { expect, test, vi } from 'vitest';
import { buildProgress } from '../../src/domain/progress.ts';
import {
  foldDay,
  offerAfter,
  weekEntries,
  weekLeads,
  weekOf,
  type Entry,
} from '../../src/domain/week.ts';
import type { Goal } from '../../src/domain/types.ts';
import { data, goal as path, section, step, tick } from './fixtures.ts';

const goal = (type: Goal['type'], date: string) => ({ id: date, type, date }) as Goal;

test('the week shows nothing due on a past day and names the first test after it', () => {
  const goals = [
    goal('homework', '2026-12-21'),
    goal('homework', '2026-12-23'),
    goal('homework', '2026-12-28'),
    goal('vocab', '2026-12-30'),
  ];
  const { days, next } = weekOf(goals, [{ profileId: 'p', day: '2026-12-21' }], '2026-12-22');
  expect(days.map((d) => d.learnt)).toEqual([true, false, false, false, false, false, false]);
  expect(days.flatMap((d) => d.due.map((g) => g.date))).toEqual(['2026-12-23']);
  expect(next?.date).toBe('2026-12-30');
  expect(weekLeads(goals.slice(0, 3), '2026-12-22')).toBe(true); // homework has no path
});

test('the plan names what comes on which day, and a past day only what was done', () => {
  const routine = (id: string, weekdays: number[]) =>
    path(id, [section('A', [step(id, 1)])], { type: 'routine', repeat: 'daily', weekdays });
  const d = data({
    goals: [routine('done', [0]), routine('missed', [0]), routine('thu', [3])],
    ticks: [tick('done', 'done', 'donet1', '2026-12-21')],
  });
  const week = weekEntries(d, buildProgress(d), [], '2026-12-22');
  expect(week.map((day) => day.map((e) => [e.key.split('/')[0], e.done]))).toEqual([
    [['done', true]],
    [],
    [],
    [['thu', false]],
    [],
    [],
    [],
  ]);
});

test('the offer to plan follows the last written test until it is turned down or met', () => {
  const written = (date: string, offerDismissed?: boolean) =>
    ({ ...goal('vocab', date), offerDismissed }) as Goal;
  const old = written('2026-12-01'),
    today = '2026-12-22';
  expect(offerAfter([old, written('2026-12-21'), written(today)], today)?.date).toBe('2026-12-21');
  expect(offerAfter([old, written('2026-12-21', true)], today)).toBeNull();
  const planned = path('p', [section('A', [step('s', 1)])], {
    type: 'routine',
    repeat: 'daily',
    weekdays: [1],
  });
  expect(offerAfter([old, planned], today)).toBeNull();
});

test('a resting test gives way to the week only while sharing is on', () => {
  const resting = [{ ...goal('exam', '2027-03-01'), locked: true }];
  const before = weekLeads(resting, '2026-12-22');
  vi.stubEnv('LERNPFAD_SHARE', 'on');
  expect([before, weekLeads(resting, '2026-12-22')]).toEqual([false, true]);
  vi.unstubAllEnvs();
});

test('a routine with more than three entries is folded into one, a short one stays listed', () => {
  const entry = (goalId: string, n: number) =>
    ({ goalId, routine: goalId, key: `${goalId}${n}` }) as Entry;
  const day = [...[1, 2, 3, 4].map((n) => entry('long', n)), entry('short', 1)];
  expect(foldDay(day).map((e) => [e.key, 'entries' in e ? e.entries.length : 0])).toEqual([
    ['long', 4],
    ['short1', 0],
  ]);
});
