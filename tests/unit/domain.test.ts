import { describe, expect, it } from 'vitest';
import { badgesNow, cupIndex, safeStepsBySubject } from '../../src/domain/badges.ts';
import { expectedOutcome, wellCalibrated } from '../../src/domain/calibration.ts';
import { celebrate } from '../../src/domain/celebrate.ts';
import { layoutPath } from '../../src/domain/pathmap.ts';
import { buildProgress } from '../../src/domain/progress.ts';
import { daysThisWeek, routineRun } from '../../src/domain/routine.ts';
import {
  buildPlan,
  candidates,
  resolvePlan,
  swapItem,
  taskMinutes,
} from '../../src/domain/today.ts';
import type { Level, ProfileData } from '../../src/domain/types.ts';
import { isGoalLocked, nextStepId, stepAccess } from '../../src/domain/unlock.ts';
import { levelInfo, xpOf } from '../../src/domain/xp.ts';
import { at, ctx, data, goal, rate, section, step, tick } from './fixtures.ts';

const T = '2026-12-22';
const badges = (d: ProfileData, today = T, free = []) =>
  badgesNow(d, buildProgress(d), ctx(today, free));

describe('xp', () => {
  it('gives 5 per tick and 5 once per rated step, whatever the face', () => {
    for (const level of [1, 2, 3, 4] as Level[])
      expect(xpOf({ ticks: [], ratings: [rate('g', 's', level)] })).toBe(5);
    expect(
      xpOf({
        ticks: [tick('g', 's', 'a'), tick('g', 's', 'b')],
        ratings: [rate('g', 's', 1), rate('g', 's', 4), rate('g', 's2', 2)],
      }),
    ).toBe(20);
  });
  it('computes levels and stays at the last rank', () => {
    expect(levelInfo(0)).toEqual({ level: 1, rank: 0, into: 0, toNext: 150 });
    expect(levelInfo(149).level).toBe(1);
    expect(levelInfo(150)).toEqual({ level: 2, rank: 1, into: 0, toNext: 150 });
    expect(levelInfo(150 * 7).rank).toBe(7);
    expect(levelInfo(150 * 50)).toMatchObject({ level: 51, rank: 7 });
  });
});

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

describe('today plan', () => {
  const steps = (p: string, k: number) => Array.from({ length: k }, (_, i) => step(`${p}${i + 1}`));
  it('sorts by section day, days to the test, then lowest rating', () => {
    const d = data({
      goals: [
        goal('far', [section('F', steps('f', 1))], { date: '2027-01-20' }),
        goal('near', [section('N', steps('n', 3))], { date: '2026-12-28' }),
        goal('planned', [section('P', steps('p', 1), { day: T })], { date: '2027-02-20' }),
        goal('missed', [section('M', steps('m', 1), { day: '2026-12-20' })]),
      ],
      ratings: [rate('near', 'n1', 3), rate('near', 'n3', 1)],
    });
    expect(candidates(d, T).map((c) => c.stepId)).toEqual(['p1', 'm1', 'n3', 'n2', 'n1', 'f1']);
  });
  it('puts sections planned for a later day last', () => {
    const d = data({
      goals: [
        goal('g', [
          section('A', steps('a', 1)),
          section('B', steps('b', 1), { day: '2026-12-30' }),
        ]),
      ],
      opened: [{ id: 'o', profileId: 'p', goalId: 'g', sectionId: 'B' }],
    });
    expect(candidates(d, T).map((c) => c.stepId)).toEqual(['a1', 'b1']);
  });
  it('takes two per test and one per routine first, then fills up', () => {
    const near = goal('near', [section('N', steps('n', 4))], { date: '2026-12-28' });
    const far = goal('far', [section('F', steps('f', 2))], { date: '2027-01-20' });
    const weekly = goal('w', [section('W', steps('w', 3))], { type: 'routine' });
    expect(buildPlan(data({ goals: [near, far] }), T, 3).map((i) => i.stepId)).toEqual([
      'n1',
      'n2',
      'f1',
    ]);
    expect(buildPlan(data({ goals: [near] }), T, 3).map((i) => i.stepId)).toEqual([
      'n1',
      'n2',
      'n3',
    ]);
    expect(buildPlan(data({ goals: [near, weekly] }), T, 3).map((i) => i.stepId)).toEqual([
      'n1',
      'n2',
      'w1',
    ]);
    expect(buildPlan(data({ goals: [weekly] }), T, 3)).toHaveLength(3);
    expect(buildPlan(data({ goals: [near] }), T, 1)).toHaveLength(1);
  });
  it('leaves out daily routines, past, finished and locked goals', () => {
    const s = [section('A', steps('a', 1))];
    expect(
      candidates(
        data({
          goals: [
            goal('d', s, { type: 'routine', repeat: 'daily' as const }),
            goal('p', s, { date: '2026-12-21' }),
            goal('f', s, { doneAt: 1 }),
            goal('l', s, { locked: true }),
          ],
        }),
        T,
      ),
    ).toEqual([]);
    expect(candidates(data({ goals: [goal('t', s, { date: T })] }), T)).toHaveLength(1);
  });
  it('swaps for something that was not shown yet', () => {
    const d = data({ goals: [goal('g', [section('A', steps('a', 3))])] });
    const plan = buildPlan(d, T, 1);
    const one = swapItem(d, T, plan, 0, [])!;
    expect(one[0]!.stepId).toBe('a2');
    expect(swapItem(d, T, one, 0, plan)![0]!.stepId).toBe('a3');
    expect(
      swapItem(data({ goals: [goal('g', [section('A', steps('a', 1))])] }), T, plan, 0, []),
    ).toBeNull();
  });
  it('keeps done items and drops deleted ones', () => {
    const d = data({
      goals: [goal('g', [section('A', steps('a', 2))])],
      ticks: [tick('g', 'a1', 'a1t1')],
    });
    const items = [
      { goalId: 'g', stepId: 'a1', taskId: 'a1t1' },
      { goalId: 'x', stepId: 'a1', taskId: 'a1t1' },
    ];
    expect(resolvePlan(d, items, T, buildProgress(d)).map((r) => r.done)).toEqual([true]);
  });
  it('reads minutes from the task, the text, or the stage', () => {
    expect(taskMinutes({ id: 't', text: 'x', minutes: 7 }, 10)).toBe(7);
    expect(taskMinutes({ id: 't', text: 'Lesen (12 Min.)' }, 10)).toBe(12);
    expect(taskMinutes({ id: 't', text: 'Lesen' }, 10)).toBe(10);
  });
});

describe('routine run and week', () => {
  const g = goal('r', [section('A', [step('a', 2)])], {
    type: 'routine',
    repeat: 'daily' as const,
  });
  const full = (...days: string[]) =>
    days.flatMap((d) => [tick('r', 'a', 'at1', d), tick('r', 'a', 'at2', d)]);
  const run = (
    days: string[],
    today: string,
    free: { from: string; to: string }[] = [],
    extra: ReturnType<typeof tick>[] = [],
  ) => {
    const ticks = [...full(...days), ...extra];
    return routineRun(g, buildProgress({ ticks, ratings: [] }), ticks, ctx(today, free));
  };
  it('counts consecutive full days; today may still be open', () => {
    expect(run(['2026-12-21', '2026-12-22'], T)).toBe(2);
    expect(run(['2026-12-21'], T)).toBe(1);
    expect(run(['2026-12-18'], T)).toBe(0); // Saturday was missed
    expect(run([], T)).toBe(0);
    expect(run(['2026-12-21'], T, [], [tick('r', 'a', 'at1', T)])).toBe(1);
  });
  it('is not broken by Sundays or holidays', () => {
    expect(run(['2026-12-19', '2026-12-21'], T)).toBe(2);
    expect(
      run(['2026-12-22', '2027-01-04'], '2027-01-04', [{ from: '2026-12-23', to: '2027-01-02' }]),
    ).toBe(2);
  });
  it('runs across clock changes', () => {
    expect(run(['2026-10-23', '2026-10-24', '2026-10-25', '2026-10-26'], '2026-10-26')).toBe(4);
    expect(run(['2027-03-26', '2027-03-27', '2027-03-28', '2027-03-29'], '2027-03-29')).toBe(4);
  });
  it('counts learning days from Monday to Sunday, also across the year', () => {
    const l = (day: string) => ({ profileId: 'p', day });
    expect(
      daysThisWeek(
        [
          l('2026-12-27'),
          l('2026-12-28'),
          l('2026-12-31'),
          l('2027-01-01'),
          l('2027-01-03'),
          l('2027-01-04'),
        ],
        '2027-01-02',
      ),
    ).toBe(4);
  });
});

describe('calibration', () => {
  it('maps averages to outcomes', () =>
    expect([4, 3, 2.9, 2, 1.9].map(expectedOutcome)).toEqual([1, 1, 2, 2, 3]));
  it('needs two sections and three quarters matching', () => {
    const g = goal(
      'g',
      ['A', 'B', 'C', 'D'].map((s) => section(s, [step(s.toLowerCase())])),
    );
    const p = buildProgress({
      ticks: [],
      ratings: [rate('g', 'a', 4), rate('g', 'b', 2), rate('g', 'c', 1), rate('g', 'd', 3)],
    });
    const r = (sectionId: string, outcome: 1 | 2 | 3) => ({
      id: sectionId,
      profileId: 'p',
      goalId: 'g',
      sectionId,
      outcome,
      at: 1,
    });
    expect(wellCalibrated(p, g, [r('A', 1)])).toBe(false);
    expect(wellCalibrated(p, g, [r('A', 1), r('B', 2)])).toBe(true);
    expect(wellCalibrated(p, g, [r('A', 1), r('B', 2), r('C', 3), r('D', 3)])).toBe(true);
    expect(wellCalibrated(p, g, [r('A', 1), r('B', 2), r('C', 1), r('D', 3)])).toBe(false);
    expect(wellCalibrated(p, g, [r('A', 1), r('B', 1), { ...r('B', 2), at: 2 }])).toBe(true);
  });
});

describe('badges and cups', () => {
  const g2 = goal(
    'g',
    [
      section('A', [step('a1'), step('a2')]),
      section('B', [step('m1', 1, { kind: 'mock' }), step('m2', 1, { kind: 'mock' })]),
    ],
    { date: '2027-01-10' },
  );
  it('awards cups at 3, 8, 15 and 25', () => {
    expect([2, 3, 7, 8, 14, 15, 24, 25].map(cupIndex)).toEqual([0, 1, 1, 2, 2, 3, 3, 4]);
    const d = data({
      goals: [g2],
      ratings: [rate('g', 'a1', 3), rate('g', 'a1', 1, at(T) + 1), rate('g', 'a2', 2)],
    });
    expect(safeStepsBySubject(d, buildProgress(d)).get('sub1')).toBe(1); // a later honest rating takes nothing away
  });
  it('covers the rating badges', () => {
    const t0 = at('2027-01-08');
    expect([...badges(data({ goals: [g2] }))]).toEqual([]);
    expect([...badges(data({ goals: [g2], ratings: [rate('g', 'a1', 1, t0)] }))]).toEqual([
      'first-rating',
    ]);
    expect(
      badges(
        data({ goals: [g2], ratings: [rate('g', 'a1', 1, t0), rate('g', 'a1', 2, t0 + 1)] }),
      ).has('improved'),
    ).toBe(true);
    const leap = badges(
      data({ goals: [g2], ratings: [rate('g', 'a1', 1, t0), rate('g', 'a1', 4, t0 + 1)] }),
    );
    expect(leap.has('leap')).toBe(true);
    expect(
      badges(
        data({ goals: [g2], ratings: [rate('g', 'a1', 2, t0), rate('g', 'a1', 4, t0 + 1)] }),
      ).has('improved'),
    ).toBe(false);
    const all = (l: Level) => ['a1', 'a2', 'm1', 'm2'].map((s) => rate('g', s, l, t0));
    expect(badges(data({ goals: [g2], ratings: all(1) })).has('all-rated')).toBe(true);
    expect(badges(data({ goals: [g2], ratings: all(3) })).has('section-safe')).toBe(true);
    expect(badges(data({ goals: [g2], ratings: all(3) })).has('goal-super')).toBe(false);
    expect(badges(data({ goals: [g2], ratings: all(4) })).has('goal-super')).toBe(true);
  });
  it('covers early start, mock exams, counts, subjects and week goal', () => {
    expect(
      badges(data({ goals: [g2], ticks: [tick('g', 'a1', 'a1t1', '2027-01-03')] })).has(
        'early-start',
      ),
    ).toBe(true);
    expect(
      badges(data({ goals: [g2], ticks: [tick('g', 'a1', 'a1t1', '2027-01-04')] })).has(
        'early-start',
      ),
    ).toBe(false);
    const m = [tick('g', 'm1', 'm1t1')];
    expect(badges(data({ goals: [g2], ticks: m })).has('mock-1')).toBe(true);
    expect(badges(data({ goals: [g2], ticks: m })).has('mock-2')).toBe(false);
    expect(
      badges(data({ goals: [g2], ticks: [...m, tick('g', 'm2', 'm2t1')] })).has('mock-2'),
    ).toBe(true);
    const many = (k: number) =>
      badges(data({ ticks: Array.from({ length: k }, (_, i) => tick('g', 's', `t${i}`)) }));
    expect(
      [9, 10, 50, 100].map(
        (k) => ['ticks-10', 'ticks-50', 'ticks-100'].filter((b) => many(k).has(b as never)).length,
      ),
    ).toEqual([0, 1, 2, 3]);
    const three = ['sub1', 'sub2', 'sub3'].map((s) =>
      goal(s, [section('A', [step('a1')])], { subjectId: s }),
    );
    expect(
      badges(data({ goals: three, ticks: three.map((g) => tick(g.id, 'a1', 'a1t1')) })).has(
        'three-subjects',
      ),
    ).toBe(true);
    expect(
      badges(
        data({
          learnDays: ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'].map((day) => ({
            profileId: 'p',
            day,
          })),
        }),
        '2026-12-24',
      ).has('week-goal'),
    ).toBe(true);
  });
  it('covers routines', () => {
    const r = goal('r', [section('A', [step('a', 1)])], {
      type: 'routine',
      repeat: 'daily' as const,
    });
    const days = (k: number, m = '12') =>
      Array.from({ length: k }, (_, i) =>
        tick('r', 'a', 'at1', `2026-${m}-${String(i + 1).padStart(2, '0')}`),
      );
    expect(badges(data({ goals: [r], ticks: days(3) }), '2026-12-03').has('routine-3')).toBe(true);
    expect(badges(data({ goals: [r], ticks: days(7) }), '2026-12-07').has('routine-run-7')).toBe(
      true,
    );
    expect(badges(data({ goals: [r], ticks: days(6) }), '2026-12-06').has('routine-run-7')).toBe(
      false,
    );
    expect(badges(data({ goals: [r], ticks: days(30) }), '2026-12-30').has('routine-30')).toBe(
      true,
    );
  });
});

describe('celebration priority', () => {
  const g = goal('g', [
    section('A', [step('a1', 1), step('a2', 1)]),
    section('B', [step('b1', 1, { kind: 'mock' })]),
  ]);
  const play = (before: Partial<ProfileData>, after: Partial<ProfileData>) =>
    celebrate(data({ goals: [g], ...before }), data({ goals: [g], ...before, ...after }), ctx());
  it('shows only the most important one', () => {
    const r3 = ['a1', 'a2'].map((s) => rate('g', s, 4));
    expect(play({ ratings: r3 }, { ratings: [...r3, rate('g', 'b1', 4)] })).toEqual({
      kind: 'cup',
      subjectId: 'sub1',
      cup: 1,
    });
    const low = [...r3, rate('g', 'b1', 3)];
    expect(play({ ratings: low }, { ratings: [...low, rate('g', 'b1', 4, at(T) + 5)] })?.kind).toBe(
      'goal-super',
    );
    const t2 = [tick('g', 'a1', 'a1t1'), tick('g', 'a2', 'a2t1')];
    expect(play({ ticks: t2 }, { ticks: [...t2, tick('g', 'b1', 'b1t1')] })?.kind).toBe(
      'goal-done',
    );
    expect(play({}, { ticks: [tick('g', 'b1', 'b1t1')] })?.kind).toBe('mock');
    expect(play({ ticks: t2.slice(0, 1) }, { ticks: t2 })?.kind).toBe('section-done');
    expect(play({ ratings: r3.slice(0, 1) }, { ratings: r3 })?.kind).toBe('section-safe');
    const days = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'].map((day) => ({
      profileId: 'p',
      day,
    }));
    const earned = [{ profileId: 'p', badgeId: 'week-goal', at: 0 }];
    expect(play({ learnDays: days.slice(1) }, { learnDays: days, earned })?.kind).toBe('week');
    expect(play({}, { earned })).toEqual({ kind: 'badge', badgeId: 'week-goal' });
    expect(play({}, { ticks: t2.slice(0, 1) })).toEqual({ kind: 'opened', count: 1 });
    expect(play({}, {})).toBeNull();
  });
});

describe('path layout', () => {
  it('stays inside the width for all sizes', () => {
    for (const w of [300, 340, 700, 1000, 1200])
      for (const c of [1, 7, 13, 60]) {
        const l = layoutPath(w, c);
        expect(l.pos).toHaveLength(c + 1);
        expect(l.segments).toHaveLength(c);
        for (const p of l.pos) {
          expect(p.x).toBeGreaterThanOrEqual(l.labelW / 2 - 1);
          expect(p.x).toBeLessThanOrEqual(w - l.labelW / 2 + 1);
          expect(p.y).toBeLessThan(l.height);
        }
      }
  });
});
