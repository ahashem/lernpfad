import { describe, expect, it } from 'vitest';
import { isOver } from '../../src/domain/progress.ts';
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
