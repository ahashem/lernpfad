import { expect, it } from 'vitest';
import { exportBackup, readBackup, restoreBackup } from '../../src/db/backup.ts';
import { read, write } from '../../src/db/index.ts';
import { updateProfile } from '../../src/db/profiles.ts';
import { startYear, undoYear } from '../../src/db/schoolYear.ts';
import { loadAll } from '../../src/db/store.ts';
import { nextYear } from '../../src/domain/schoolYear.ts';
import type { ProfileData } from '../../src/domain/types.ts';
import { xpOf } from '../../src/domain/xp.ts';
import { at, data, goal, rate, section, step, tick } from './fixtures.ts';

const routine = { type: 'routine', repeat: 'weekly' } as const;
const steps = [section('a', [step('s')])];
const load = async (id = 'p') => (await read((tx) => loadAll(tx, id)))!;
/** Klasse 6 in 2026-27, with sub3 on the shelf. */
const seed = async (): Promise<ProfileData> => {
  const goals = [
    goal('open', steps),
    goal('done', steps, { doneAt: 5, subjectId: 'sub2' }),
    goal('week', steps, routine),
    goal('rest', steps, { ...routine, subjectId: 'sub3' }),
  ];
  const d = data({ goals, ticks: [tick('open', 's', 'st1')], ratings: [rate('done', 's', 4)] });
  d.profile.createdAt = at('2026-12-22');
  d.subjects[2]!.archived = true;
  await restoreBackup([d], () => 'replace');
  return load();
};
const biology = { ...data().subjects[0]!, id: 'new' };
const subjects = { archive: ['sub2'], revive: ['sub3'], add: [biology] };
const next = { schoolYear: '2027-28', grade: 7, useStage: true, ...subjects };
const shelved = (d: ProfileData) => d.goals.filter((g) => g.shelvedIn).map((g) => g.id);
const records = (d: ProfileData) => ({ ...d, profile: { ...d.profile, updatedAt: 0, year: 0 } });

it('starts once on a double tap, keeps all XP, and undo brings everything back', async () => {
  const old = await seed();
  await Promise.all([startYear('p', next), startYear('p', next)]);
  const started = await load();
  expect(shelved(started).sort()).toEqual(['done', 'open', 'rest']);
  expect(started.profile).toMatchObject({ grade: 7, stage: 'S4', year: { schoolYear: '2027-28' } });
  expect(xpOf(started)).toBe(xpOf(old));
  await undoYear('p');
  expect(records(await load())).toEqual(records(old));
});
it('undo keeps books, new goals and settings that came after the start', async () => {
  await seed();
  await startYear('p', next);
  await write(async (tx) => {
    await tx.put('subjects', { ...biology, books: [{ title: 'B', kind: '' }] });
    await tx.add('goals', [goal('fresh', steps, { subjectId: 'sub3' })]);
  });
  await updateProfile('p', { motto: 'Neu' });
  await undoYear('p');
  const d = await load();
  expect(d.subjects.filter((s) => !s.archived)).toHaveLength(4);
  expect(d.profile).toMatchObject({ motto: 'Neu', grade: 6, skin: 'wald' });
});
it('a change of school is undone with the grade, also in a restored copy', async () => {
  await seed();
  await startYear('p', { ...next, schoolType: 'gymnasium' });
  const [backup] = await readBackup(new Blob([JSON.stringify(await exportBackup(['p']))]));
  expect(backup!.profile.schoolType).toBe('gymnasium');
  const [copy] = await restoreBackup([backup!], () => 'copy');
  await undoYear(copy!);
  expect((await load(copy)).profile.schoolType).toBeUndefined();
});
it('taking the school type back at a new year clears it, and undo restores it', async () => {
  await seed();
  await updateProfile('p', { schoolType: 'gymnasium' });
  await startYear('p', { ...next, schoolType: null });
  expect((await load()).profile.schoolType).toBeUndefined();
  await undoYear('p');
  expect((await load()).profile.schoolType).toBe('gymnasium');
});
it('undo covers only the latest start, and the same stage keeps the motto', async () => {
  await seed();
  await startYear('p', next);
  await updateProfile('p', { motto: 'Unser' });
  await startYear('p', { ...next, schoolYear: '2028-29', grade: 8, add: [] });
  expect((await load()).profile.motto).toBe('Unser');
  await undoYear('p');
  await undoYear('p');
  const d = await load();
  expect(d.profile).toMatchObject({ grade: 7, year: { schoolYear: '2027-28' } });
  expect(shelved(d)).toHaveLength(3);
});
it('a start can be undone in a restored copy', async () => {
  await seed();
  await startYear('p', next);
  const [backup] = await readBackup(new Blob([JSON.stringify(await exportBackup(['p']))]));
  expect(backup).toEqual(await load());
  const [copy] = await restoreBackup([backup!], () => 'copy');
  await undoYear(copy!);
  expect((await load(copy)).subjects.map((s) => s.archived)).toEqual([false, false, true]);
});
it('a goal for the new year stays when it was entered before the start', async () => {
  await seed();
  const later = { date: '2027-09-10' },
    added = [
      goal('september', steps, { ...later, subjectId: undefined }),
      goal('dropped', steps, { ...later, subjectId: 'sub2' }),
      goal('expected', steps, { expectedWeek: '2027-09-06', subjectId: undefined }),
    ];
  await write((tx) => tx.add('goals', added));
  await startYear('p', next);
  const { goals } = await load();
  const current = goals.filter((g) => !g.shelvedIn).map((g) => g.id);
  expect(current.sort()).toEqual(['expected', 'september', 'week']);
  await undoYear('p');
  expect(shelved(await load())).toEqual([]);
});
it.each([
  ['2026-12-22', '2027-28'],
  ['2027-08-01', '2027-28'],
  ['2029-09-01', '2029-30'],
])('on %s a child from 2026-27 can start %s', (today, year) => {
  const profile = { createdAt: at('2026-12-22') };
  expect(nextYear(profile, today)).toBe(year);
  expect(nextYear({ ...profile, year: { schoolYear: '2030-31' } }, today)).toBeNull();
});
