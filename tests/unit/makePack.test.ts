import { expect, it } from 'vitest';
import { firstWeek, makePack } from '../../src/db/makePack.ts';
import type { Goal } from '../../src/domain/types.ts';
import { data, goal, section, step } from './fixtures.ts';

const START = '2026-08-24';
const one = (id: string, over: Partial<Goal>) =>
  goal(id, [{ ...section('A', [step(id)]), day: '2026-09-01' }], { title: id, ...over });
it('sends weeks and a number of days, never a date, weekday, name, result or homework', () => {
  const d = data();
  d.profile.nickname = 'secret-name';
  const hidden = { target: 'secret', resultNote: 'secret', windowText: 'secret' };
  const made = makePack(
    d,
    [
      one('before', { date: '2026-08-19', ...hidden }),
      one('dated', { date: '2026-09-09', shelvedIn: '2025-26', doneAt: 1 }),
      one('expected', { expectedWeek: '2026-09-21', date: null }),
      one('routine', {
        type: 'routine',
        repeat: 'daily',
        date: null,
        startsOn: '2026-10-28',
        weekdays: [1, 3],
      }),
      one('homework', { type: 'homework' }),
    ],
    { title: 'x', start: '2026-08-26', steps: true },
  );
  expect(made.subjects.flatMap((s) => s.goals).map((g) => [g.title, g.week, g.perWeek])).toEqual([
    ['before', undefined, undefined],
    ['dated', 3, undefined],
    ['expected', 5, undefined],
    ['routine', 10, 2],
  ]);
  expect(JSON.stringify(made)).not.toMatch(/202\d-\d\d|secret|homework|weekdays|startsOn/);
});
it('gives a single goal no week and no number of days, and proposes week 1', () => {
  const routine = one('r', { type: 'routine', repeat: 'daily', weekdays: [1], date: '2026-09-09' });
  const [sent] = makePack(data(), [routine]).subjects[0]!.goals;
  expect(Object.keys(sent!)).toEqual(['type', 'title', 'repeat', 'sections']);
  expect(firstWeek([routine, one('a', { date: '2026-09-18' })])).toBe(START);
});
it('leaves the learning steps of tests out unless asked, and keeps those of routines', () => {
  const goals = [one('test', {}), one('routine', { type: 'routine' })];
  const made = makePack(data(), goals, { title: 'x', start: null, steps: false });
  expect(made.subjects[0]!.goals.map((g) => !!g.sections)).toEqual([false, true]);
});
