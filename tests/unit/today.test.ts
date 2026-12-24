import { describe, expect, it } from 'vitest';
import { makeGoal, makePlanEntry } from '../../src/db/goals.ts';
import { buildProgress } from '../../src/domain/progress.ts';
import {
  buildPlan,
  candidates,
  loadOf,
  nextTaskDay,
  isOwnEntry,
  planDays,
  resolvePlan,
  routinesOn,
  swapItem,
  taskMinutes,
  waitingHomework,
} from '../../src/domain/today.ts';
import type { DayRange, FreeDay } from '../../src/domain/types.ts';
import { data, goal, rate, section, step, tick } from './fixtures.ts';

const T = '2026-12-22';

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
  it.each([
    ['a chosen day', '2026-12-22', {}, 1],
    ['another day', '2026-12-23', {}, 0],
    [
      'a day off',
      '2026-12-22',
      { freeDays: [{ id: 'f', profileId: 'p', from: '2026-12-22', to: '2026-12-22' }] },
      0,
    ],
    ['a holiday', '2026-12-29', { holidays: [{ from: '2026-12-23', to: '2027-01-02' }] }, 0],
  ])(
    'lists a routine on Tuesdays only when it is due: %s',
    (
      _,
      day,
      { freeDays = [], holidays = [] }: { freeDays?: FreeDay[]; holidays?: DayRange[] },
      listed,
    ) => {
      const latin = goal('r', [], { type: 'routine', repeat: 'daily', weekdays: [1] });
      expect(routinesOn(data({ goals: [latin], freeDays }), holidays, day)).toHaveLength(listed);
    },
  );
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
    const late = goal('late', s, { type: 'project', date: '2026-12-21' });
    const both = data({ goals: [late, goal('next', s, { date: '2026-12-23' })] });
    expect(candidates(both, T).map((c) => c.goalId)).toEqual(['next', 'late']);
  });
  it('leaves out goals of a subject that was put away', () => {
    const d = data({ goals: [goal('g', [section('A', steps('a', 1))])] });
    const plan = buildPlan(d, T, 1);
    expect(plan).toHaveLength(1);
    d.subjects[0]!.archived = true;
    expect(buildPlan(d, T, 1)).toEqual([]);
    expect(resolvePlan(d, plan, T, buildProgress(d))).toEqual([]);
  });
  it('swaps for something that was not shown yet', () => {
    const d = data({ goals: [goal('g', [section('A', steps('a', 3))])] });
    const plan = buildPlan(d, T, 1);
    const one = swapItem(d, T, { items: plan, item: plan[0]!, shown: [] })!;
    expect(one[0]!.stepId).toBe('a2');
    expect(swapItem(d, T, { items: one, item: one[0]!, shown: plan })![0]!.stepId).toBe('a3');
    expect(
      swapItem(data({ goals: [goal('g', [section('A', steps('a', 1))])] }), T, {
        items: plan,
        item: plan[0]!,
        shown: [],
      }),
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
  it.each([
    ['tomorrow', {}, '2026-12-23'],
    [
      'after days off',
      { freeDays: [{ id: 'f', profileId: 'p', from: T, to: '2026-12-25' }] },
      '2026-12-26',
    ],
    ['never, with everything ticked', { ticks: [tick('g', 'a1', 'a1t1')] }, undefined],
  ])('names the next day with a task: %s', (_, over, day) => {
    const d = data({ goals: [goal('g', [section('A', [step('a1', 1)])])], ...over });
    expect(nextTaskDay(d, [], T)).toBe(day);
  });
  it('reads minutes from the task, the text, or the stage', () => {
    expect(taskMinutes({ id: 't', text: 'x', minutes: 7 }, 10)).toBe(7);
    expect(taskMinutes({ id: 't', text: 'Lesen (12 Min.)' }, 10)).toBe(12);
    expect(taskMinutes({ id: 't', text: 'Lesen' }, 10)).toBe(10);
  });
  it('takes the number of tasks from the weekday, and none on a free day', () => {
    const d = data({
      freeDays: [{ id: 'f', profileId: 'p', from: '2026-12-25', to: '2026-12-26' }],
    });
    d.profile.tasksByWeekday = [3, 0, 1, 3, 3, 3, 0];
    expect(['2026-12-21', T, '2026-12-23', '2026-12-25'].map((x) => loadOf(d, x))).toEqual([
      3, 0, 1, 0,
    ]);
  });
  it('puts homework due tomorrow first and lets later homework wait', () => {
    const work = (id: string, date: string) =>
      goal(id, [section('H', [step(id, 1)])], { type: 'homework', date });
    const exam = goal('e', [section('E', steps('e', 1), { day: T })], { date: '2026-12-23' });
    const d = data({ goals: [exam, work('soon', '2026-12-23'), work('late', '2026-12-30')] });
    expect(candidates(d, T).map((c) => c.goalId)).toEqual(['soon', 'e']);
    expect(waitingHomework(d, T)?.id).toBe('late');
    d.goals.push(work('second', '2026-12-23'));
    expect(buildPlan(d, T, 1).map((i) => i.goalId)).toEqual(['soon', 'second']);
  });
  it('plans homework before days without tasks, not on the day it is due', () => {
    const d = data({
      goals: [goal('h', [section('H', [step('h', 1)])], { type: 'homework', date: '2026-12-28' })],
    });
    d.profile.tasksByWeekday = [3, 3, 3, 3, 3, 0, 0];
    const planned = (day: string) => buildPlan(d, day, 3).length;
    expect(['2026-12-24', '2026-12-25'].map(planned)).toEqual([0, 1]);
  });
});

it('closes a weekday for planning once it is full, or has no tasks at all', () => {
  const entry = goal('r', [section('A', [step('a', 1)])], {
    type: 'routine',
    repeat: 'daily',
    weekdays: [1],
  });
  const d = data({ goals: [entry] });
  d.profile.tasksByWeekday = [2, 2, 2, 2, 2, 2, 0];
  expect(planDays(d, T, 1)).toEqual([null, 'full', null, null, null, null, 'free']);
  expect(planDays(d, T, 2)[1]).toBeNull();
});

it('lets only entries of the week plan be taken out, not a routine from the goal editor', () => {
  const entry = makePlanEntry('p', { title: 'Lesen', subjectId: undefined, weekdays: [1] });
  const core = { profileId: 'p', type: 'routine', title: 'Lesen', date: null } as const;
  expect(isOwnEntry(entry)).toBe(true);
  expect(isOwnEntry({ ...makeGoal(core), weekdays: [1] })).toBe(false);
});
