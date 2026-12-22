import { expect, test } from 'vitest';
import { weekLeads, weekOf } from '../../src/domain/week.ts';
import type { Goal } from '../../src/domain/types.ts';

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
