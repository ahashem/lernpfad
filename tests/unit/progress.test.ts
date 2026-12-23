import { describe, expect, it } from 'vitest';
import { isOver, restingTests } from '../../src/domain/progress.ts';
import { isGoalLocked } from '../../src/domain/unlock.ts';
import { goal } from './fixtures.ts';

describe('a test expected in a week', () => {
  it.each([
    ['2026-09-12', true, false],
    ['2026-09-13', false, false],
    ['2026-10-18', false, false],
    ['2026-10-19', false, true],
  ])('treats a test expected in a week rightly on %s', (day, locked, over) => {
    const e = { ...goal('g', []), locked: true, expectedWeek: '2026-09-28' };
    expect([isGoalLocked(e, day), isOver(e, day)]).toEqual([locked, over]);
  });
  it('lets a real date win over the expected week', () => {
    const e = { ...goal('g', []), locked: true, expectedWeek: '2026-09-28', date: '2026-11-20' };
    expect([isGoalLocked(e, '2026-10-19'), isOver(e, '2026-11-21')]).toEqual([true, true]);
    expect(isOver(e, '2026-10-19')).toBe(false);
  });
});

it('offers the waiting tests of a subject, the one expected nearest to the date first', () => {
  const waiting = (id: string, extra = {}) => ({
    ...goal(id, []),
    subjectId: 'm',
    date: null,
    ...extra,
  });
  const goals = [
    waiting('no week'),
    waiting('june', { expectedWeek: '2027-06-07' }),
    waiting('march', { expectedWeek: '2027-03-01' }),
    waiting('dated', { date: '2027-03-02' }),
    waiting('closed', { doneAt: 1 }),
    waiting('routine', { type: 'routine' }),
    waiting('other subject', { subjectId: 'd' }),
  ];
  const ids = restingTests(goals, 'm', '2027-03-11').map((g) => g.id);
  expect(ids).toEqual(['march', 'june', 'no week']);
});
