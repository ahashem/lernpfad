import { expect, it } from 'vitest';
import { exportBackup, readBackup, restoreBackup } from '../../src/db/backup.ts';
import { makeHomework, saveGoal } from '../../src/db/goals.ts';
import { createProfile } from '../../src/db/profiles.ts';
import { data, goal } from './fixtures.ts';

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
