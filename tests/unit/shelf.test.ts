import { expect, it, vi } from 'vitest';
import { read } from '../../src/db/index.ts';
import { keepPack, keptPack, removePack } from '../../src/db/shelf.ts';
import { checkPack } from '../../src/db/pack.ts';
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
  vi.setSystemTime(31);
  await keepPack({ ...halfYear, title: 'P1' });
  expect(await titles()).toHaveLength(30);
  vi.setSystemTime(32);
  await keepPack({ ...halfYear, title: 'P31' });
  const kept = await titles();
  expect(kept).toHaveLength(30);
  expect(kept.slice(0, 2)).toEqual(['P31', 'P1']);
  expect(kept).not.toContain('P2');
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
