import { expect, it } from 'vitest';
import { adoptPack, hasAlready, ownSubject, type Part } from '../../src/db/adopt.ts';
import { exportBackup, restoreBackup } from '../../src/db/backup.ts';
import { checkPack } from '../../src/db/pack.ts';
import type { ProfileData } from '../../src/domain/types.ts';
import { xpOf } from '../../src/domain/xp.ts';
import { data, goal, section, step, tick } from './fixtures.ts';
import { halfYear } from './halfYear.ts';

const pack = checkPack(halfYear);
const load = async () => (await exportBackup(['p'])).profiles[0]!;
const start = (over: Partial<ProfileData>) =>
  restoreBackup([data({ subjects: [], ...over })], () => 'replace');
/** Everything, into the subjects that the screen would preselect. */
const all = ({ subjects }: ProfileData): Part[] =>
  pack.subjects.map((entry) => ({
    entry,
    subjectId: ownSubject(subjects, entry)?.id ?? null,
    goals: entry.goals,
  }));

it('gives a new child six subjects, resting tests and five routines, without XP', async () => {
  await start({});
  await adoptPack('p', all(await load()));
  const d = await load();
  expect(d.subjects.map((s) => s.key)).toEqual(['de', 'ma', 'en', 'la', 'nawi', 'gewi']);
  const tests = d.goals.filter((g) => g.type !== 'routine');
  expect([tests.length, d.goals.length - tests.length]).toEqual([27, 5]);
  expect(tests.every((g) => g.locked && g.date === null)).toBe(true);
  expect(xpOf(d)).toBe(0);
});
it('doubles nothing, brings a subject back and keeps what was there', async () => {
  const [sub] = data().subjects;
  const mine = goal('g', [section('A', [step('s')])], {
    subjectId: 'ma',
    title: 'klassenarbeit 1: große zahlen',
  });
  const subjects = [
    { ...sub!, id: 'ma', key: 'ma', name: 'Mathe' },
    { ...sub!, id: 'la', key: 'x-1', name: 'latein ', archived: true },
  ];
  await start({ subjects, goals: [mine], ticks: [tick('g', 's', 's-t0')] });
  const before = await load();
  await adoptPack('p', all(before));
  const d = await load();
  expect(d.subjects.map((s) => s.name.trim())).toHaveLength(6);
  expect(d.subjects.find((s) => s.id === 'la')!.archived).toBe(false);
  expect(d.goals).toHaveLength(32);
  expect(d.goals.find((g) => g.id === 'g')).toEqual(before.goals[0]);
  expect([d.ticks, xpOf(d)]).toEqual([before.ticks, xpOf(before)]);
  const taken = pack.subjects[1]!.goals.every((g) => hasAlready(d.goals, 'ma', g));
  expect(taken).toBe(true);
  await adoptPack('p', all(d));
  expect(await load()).toEqual(d);
});
it('leaves nothing behind when saving fails halfway', async () => {
  await start({});
  const parts = all(await load());
  const last = parts.at(-1)!;
  last.goals = [...last.goals, { ...last.goals[0]!, title: 'x'.repeat(501) }];
  await expect(adoptPack('p', parts)).rejects.toThrow();
  const d = await load();
  expect([d.subjects, d.goals]).toEqual([[], []]);
});
