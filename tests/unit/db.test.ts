import { expect, it } from 'vitest';
import { addHomework, ensurePlan } from '../../src/db/actions.ts';
import { exportBackup, readBackup, restoreBackup } from '../../src/db/backup.ts';
import { makeHomework, saveGoal } from '../../src/db/goals.ts';
import { createProfile } from '../../src/db/profiles.ts';
import { goalIssue } from '../../src/db/schema.ts';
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
