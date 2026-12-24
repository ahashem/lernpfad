import { expect, it, vi } from 'vitest';
import { read, writeQuietly } from '../../src/db/index.ts';
import { adoptGoal, undoAdoption } from '../../src/db/adopt.ts';
import { exportBackup, restoreBackup } from '../../src/db/backup.ts';
import { deleteProfile } from '../../src/db/profiles.ts';
import { keepPack, keptPack, noteAdoption, removePack } from '../../src/db/shelf.ts';
import { checkPack } from '../../src/db/pack.ts';
import { data, goal } from './fixtures.ts';
import { halfYear as raw } from './halfYear.ts';

const halfYear = checkPack(raw);

const titles = () =>
  read(async (tx) =>
    (await tx.all('shelf'))
      .sort((a, b) => b.seenAt - a.seenAt)
      .map((r) => (r.pack as typeof raw).title),
  );

it('keeps the same pack once and pushes out the oldest of more than 30', async () => {
  vi.useFakeTimers();
  for (let i = 1; i <= 30; i++) {
    vi.setSystemTime(i);
    await keepPack({ ...halfYear, title: `P${i}` });
  }
  // P3 was taken over, so a pack that was only viewed leaves before it.
  const adoption = { profileId: 'p', at: 0, goals: [], added: [], revived: [] };
  await writeQuietly((tx) => noteAdoption(tx, { ...halfYear, title: 'P3' }, adoption));
  vi.setSystemTime(31);
  await keepPack({ ...halfYear, title: 'P1' });
  expect(await titles()).toHaveLength(30);
  vi.setSystemTime(32);
  await keepPack({ ...halfYear, title: 'P31' });
  const kept = await titles();
  expect(kept).toHaveLength(30);
  expect(kept.slice(0, 2)).toEqual(['P31', 'P1']);
  expect(kept).not.toContain('P2');
  vi.setSystemTime(33);
  await keepPack({ ...halfYear, title: 'P32' });
  expect(await titles()).toContain('P3');
  expect(await titles()).not.toContain('P4');
  vi.useRealTimers();
});
it('opens a kept pack again until it is removed', async () => {
  await keepPack(halfYear);
  const row = (await read((tx) => tx.all('shelf'))).find(
    (r) => (r.pack as typeof raw).title === halfYear.title,
  )!;
  expect(await keptPack(row.id)).toEqual(halfYear);
  await removePack(row);
  expect(await keptPack(row.id)).toBeNull();
});
it('forgets what a deleted child had taken over', async () => {
  await keepPack(halfYear);
  const adoption = { profileId: 'p', at: 0, goals: ['g'], added: [], revived: [] };
  await writeQuietly((tx) => noteAdoption(tx, halfYear, adoption));
  await deleteProfile('p');
  const rows = await read((tx) => tx.all('shelf'));
  expect(rows.flatMap((r) => r.adopted ?? [])).toEqual([]);
});
it('takes back a single test for one child and leaves the other alone', async () => {
  const theirs = { ...data().subjects[0]!, id: 'q1', profileId: 'q' };
  const other = data({ goals: [], subjects: [theirs], profile: { ...data().profile, id: 'q' } });
  await restoreBackup([data({ goals: [] }), other], () => 'replace');
  for (const row of await read((tx) => tx.all('shelf'))) await removePack(row);
  await keepPack(halfYear);
  const [row] = await read((tx) => tx.all('shelf'));
  await adoptGoal(halfYear, goal('one', []));
  await adoptGoal(halfYear, goal('two', [], { profileId: 'q', subjectId: 'q1' }));
  await undoAdoption(row!.id, 'p');
  const [p, q] = (await exportBackup(['p', 'q'])).profiles;
  expect([p!.goals.length, q!.goals.length]).toEqual([0, 1]);
});
