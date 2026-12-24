import { expect, it } from 'vitest';
import { addHomework, ensurePlan } from '../../src/db/actions.ts';
import { exportBackup, readBackup, restoreBackup } from '../../src/db/backup.ts';
import {
  addRoutineOnce,
  makeHomework,
  makePlanEntry,
  makeRoutine,
  saveGoal,
  setGoalDone,
} from '../../src/db/goals.ts';
import { createProfile } from '../../src/db/profiles.ts';
import { goalIssue } from '../../src/db/goalCheck.ts';
import { changeSubject } from '../../src/db/subjects.ts';
import { finishDraft } from '../../src/domain/goalDraft.ts';
import { isOver } from '../../src/domain/progress.ts';
import { adoptPack } from '../../src/db/adopt.ts';
import { makePack } from '../../src/db/makePack.ts';
import { checkPack } from '../../src/db/pack.ts';
import type { Pack } from '../../src/db/packSchema.ts';
import { addDays } from '../../src/domain/dates.ts';
import { halfYear } from './halfYear.ts';
import { data, goal, section, step, tick } from './fixtures.ts';

// Without a browser the app runs on its memory store.
const restored = async () => {
  const file = new Blob([JSON.stringify(await exportBackup(['p']))]);
  return (await readBackup(file))[0]!.goals;
};

it.each(['0027-01-20', '0202-01-20', '20272-01-20'])('refuses the date %s', async (date) => {
  await expect(saveGoal(makeHomework('p', data().subjects[0]!, 'x', date))).rejects.toThrow('date');
  const child = { nickname: 'n', emoji: 'x', grade: 5, region: null, scaleId: '', core: [] };
  const first = { type: 'exam', subject: 0, date } as const;
  await expect(createProfile({ ...child, subjects: ['ma'], goal: first })).rejects.toThrow('date');
});
it('restores a backup in which an older version saved a mistyped year', async () => {
  const old = data({ goals: [goal('g', [], { date: '0027-01-20' })] });
  await restoreBackup([old], () => 'replace');
  expect(await restored()).toMatchObject([{ id: 'g', date: null }]);
});
it.each([
  ['🦄', '🦒'],
  ['🎸', '🧩'],
  ['🍀', '🍓'],
  ['🌈', '☀️'],
  ['🦊', '🦊'],
])('opens a backup with the picture %s as %s', async (saved, shown) => {
  const d = data();
  const old = { ...d, profile: { ...d.profile, emoji: saved } };
  await restoreBackup([old], () => 'replace');
  const file = new Blob([JSON.stringify(await exportBackup(['p']))]);
  expect((await readBackup(file))[0]!.profile.emoji).toBe(shown);
});
it('restores and edits a goal whose archived steps go beyond the limits', async () => {
  const list = (name: string, steps: number, tasks: number) => [
    section(
      name,
      Array.from({ length: steps }, (_, i) => step(`${name}${i}`, tasks)),
    ),
  ];
  const old = list('old', 200, 5);
  const ticks = old[0]!.steps.map((s) => tick('g', s.id, s.tasks[0]!.id));
  await restoreBackup([data({ goals: [goal('g', old)], ticks })], () => 'replace');
  await saveGoal(goal('g', list('new', 200, 5)));
  const [saved] = await restored();
  expect(saved!.sections[0]!.steps).toHaveLength(400);
  expect(goalIssue(saved!)).toBeNull();
  expect(goalIssue(goal('g', list('big', 201, 1)))).toBe('size');
  expect(goalIssue(goal('g', list('big', 1, 1001)))).toBe('size');
});
it('restores a backup in which twelve homeworks are due tomorrow', async () => {
  await restoreBackup(
    [data({ goals: [goal('g', [section('A', [step('s', 1)])])] })],
    () => 'replace',
  );
  await ensurePlan('p', '2026-12-22');
  for (let i = 0; i < 12; i++)
    await addHomework(makeHomework('p', data().subjects[0]!, `H${i}`, '2026-12-23'), '2026-12-22');
  expect(await restored()).toHaveLength(13);
});
it('opens a single goal again that was put away with its school year', async () => {
  const old = goal('g', [section('A', [step('s', 1)])], { doneAt: 5, shelvedIn: '2025-26' });
  await restoreBackup([data({ goals: [old] })], () => 'replace');
  await setGoalDone('g', false);
  const [backup] = (await exportBackup(['p'])).profiles;
  expect(isOver(backup!.goals[0]!, '2026-12-22')).toBe(false);
});
it('saves a week as its Monday and keeps it in a backup', async () => {
  const draft = goal('g', [], { expectedWeek: '2026-10-01' });
  const rest = { title: 'x', template: () => [], touched: true, newId: () => 'n' };
  await restoreBackup([data({ goals: [finishDraft(draft, rest)] })], () => 'replace');
  expect(await restored()).toMatchObject([{ expectedWeek: '2026-09-28' }]);
});

const sorted = ({ subjects }: Pack) =>
  subjects.map((s) =>
    s.goals
      .map((g) => JSON.stringify(g))
      .sort()
      .concat(s.name ?? ''),
  );

it('gives the same pack after it was taken over, half dated and shared again', async () => {
  const pack = checkPack(halfYear);
  const child = data({ subjects: [] });
  child.profile.grade = 5;
  await restoreBackup([child], () => 'replace');
  const parts = pack.subjects.map((entry) => ({
    entry,
    subjectId: null,
    goals: entry.goals.map((goal) => ({ goal })),
  }));
  await adoptPack('p', pack, parts, '2026-08-24');
  // The family picks the days and enters half of the dates.
  const before = (await exportBackup(['p'])).profiles[0]!;
  for (const [i, g] of before.goals.entries()) {
    const name = before.subjects.find((x) => x.id === g.subjectId)?.name;
    const entry = pack.subjects.find((x) => x.name === name)!;
    const { perWeek } = entry.goals.find((x) => x.title === g.title)!;
    if (perWeek) await saveGoal({ ...g, weekdays: [0, 1, 2, 3, 4, 5].slice(0, perWeek) });
    else if (g.type !== 'routine' && i % 2)
      await saveGoal({ ...g, date: addDays(g.expectedWeek!, i % 5), resultNote: 'secret' });
  }
  const now = (await exportBackup(['p'])).profiles[0]!;
  const again = checkPack(
    makePack(now, now.goals, { title: pack.title, start: '2026-08-24', steps: true }),
  );
  expect(sorted(again)).toEqual(sorted(pack));
});

it('takes over a pack routine only once', async () => {
  const take = () => addRoutineOnce(makeRoutine('p', 'Once', ['A']));
  await Promise.all([take(), take()]);
  const goals = (await exportBackup(['p'])).profiles[0]!.goals;
  expect(goals.filter((g) => g.title === 'Once')).toHaveLength(1);
});

it('gives a routine with one task no day that has filled up in the meantime', async () => {
  const child = { nickname: 'n', emoji: 'x', grade: 1, region: null, scaleId: '', core: [] };
  const id = await createProfile({ ...child, subjects: [], goal: null });
  const room = { today: '2026-12-21', perDay: 1 };
  const take = (title: string) => addRoutineOnce(makeRoutine(id, title, ['A'], [0]), room);
  expect([await take('First'), await take('Second')]).toEqual([true, false]);
});

it('takes over a pack routine next to what a family made under the same name', async () => {
  const child = { nickname: 'n', emoji: 'x', grade: 5, region: null, scaleId: '', core: [] };
  const id = await createProfile({ ...child, subjects: [{ name: 'Latein' }], goal: null });
  const [latein] = (await exportBackup([id])).profiles[0]!.subjects;
  await saveGoal(makePlanEntry(id, { title: 'Lesen', subjectId: undefined, weekdays: [0] }));
  await saveGoal({ ...makeRoutine(id, 'Lesen', ['Latein']), subjectId: latein!.id });
  await addRoutineOnce(makeRoutine(id, 'Lesen', ['A']));
  expect((await exportBackup([id])).profiles[0]!.goals).toHaveLength(3);
});

const withBooks = (count: number) => {
  const d = data();
  const books = Array.from({ length: count }, (_, i) => ({ title: `${i}`, kind: '' }));
  return { ...d, subjects: [{ ...d.subjects[0]!, books }] };
};

it('hands out no backup that could not be loaded again', async () => {
  await restoreBackup([withBooks(51)], () => 'replace');
  await expect(exportBackup(['p'])).rejects.toMatchObject({ code: 'backup' });
});

it('refuses a book beyond the limit and keeps the others', async () => {
  const d = withBooks(50);
  await restoreBackup([d], () => 'replace');
  const one = { title: 'x', kind: '' };
  const add = changeSubject(d.subjects[0]!.id, (s) => ({ books: [...s.books, one] }));
  await expect(add).rejects.toMatchObject({ code: 'books' });
  expect((await exportBackup(['p'])).profiles[0]!.subjects[0]!.books).toHaveLength(50);
});
