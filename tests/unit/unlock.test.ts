import { describe, expect, it } from 'vitest';
import { buildProgress } from '../../src/domain/progress.ts';
import type { ProfileData } from '../../src/domain/types.ts';
import { isGoalLocked, nextStepId, stepAccess } from '../../src/domain/unlock.ts';
import { data, goal, section, step, tick } from './fixtures.ts';

const T = '2026-12-22';

describe('opening', () => {
  const g = goal('g', [
    section('A', [step('a1'), step('a2')]),
    section('B', [step('b1')]),
    section('C', [step('c1')], { day: '2026-12-24' }),
  ]);
  const access = (d: ProfileData, today = T) =>
    Object.fromEntries(stepAccess(d.goals[0]!, buildProgress(d), d.opened, today));
  it('opens the first section, later ones at half of the previous one', () => {
    expect(access(data({ goals: [g] }))).toEqual({
      a1: 'open',
      a2: 'open',
      b1: 'notyet',
      c1: 'notyet',
    });
    expect(access(data({ goals: [g], ticks: [tick('g', 'a1', 'a1t1')] })).b1).toBe('notyet');
    expect(
      access(data({ goals: [g], ticks: [tick('g', 'a1', 'a1t1'), tick('g', 'a2', 'a2t1')] })).b1,
    ).toBe('open');
  });
  it('opens on the day, or by choice', () => {
    expect(access(data({ goals: [g] }), '2026-12-23').c1).toBe('notyet');
    expect(access(data({ goals: [g] }), '2026-12-24').c1).toBe('open');
    expect(
      access(
        data({ goals: [g], opened: [{ id: 'o', profileId: 'p', goalId: 'g', sectionId: 'B' }] }),
      ).b1,
    ).toBe('open');
  });
  it('opens placeholder goals one step at a time', () => {
    const p = { ...g, placeholder: true };
    expect(access(data({ goals: [p] }))).toMatchObject({ a1: 'open', a2: 'notyet', b1: 'notyet' });
    expect(
      access(data({ goals: [p], ticks: [tick('g', 'a1', 'a1t1'), tick('g', 'a1', 'a1t2')] })),
    ).toMatchObject({ a2: 'open', b1: 'notyet' });
  });
  it('unlocks a locked goal 21 days before the date, never without one', () => {
    expect(isGoalLocked({ ...g, locked: true }, T)).toBe(true);
    expect(isGoalLocked({ ...g, locked: true, date: '2027-01-13' }, T)).toBe(true);
    expect(isGoalLocked({ ...g, locked: true, date: '2027-01-12' }, T)).toBe(false);
  });
  it('never locks a routine without a start', () =>
    expect(isGoalLocked({ ...g, type: 'routine', locked: true }, T)).toBe(false));
  it('starts routines on startsOn and keeps daily ones fully open', () => {
    const r = { ...g, type: 'routine' as const, repeat: 'daily' as const, startsOn: '2026-12-23' };
    expect(access(data({ goals: [r] })).a1).toBe('locked');
    expect(new Set(Object.values(access(data({ goals: [r] }), '2026-12-23')))).toEqual(
      new Set(['open']),
    );
  });
  it('points to the first open step with something left', () => {
    const d = data({ goals: [g], ticks: [tick('g', 'a1', 'a1t1'), tick('g', 'a1', 'a1t2')] });
    const p = buildProgress(d);
    expect(nextStepId(g, p, stepAccess(g, p, [], T), T)).toBe('a2');
  });
});
