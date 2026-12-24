import { expect, it } from 'vitest';
import { adoptPack, hasAlready, ownSubject, undoAdoption, type Part } from '../../src/db/adopt.ts';
import { exportBackup, restoreBackup } from '../../src/db/backup.ts';
import { read } from '../../src/db/index.ts';
import { checkPack } from '../../src/db/pack.ts';
import { keepPack, removePack } from '../../src/db/shelf.ts';
import { saveGoal } from '../../src/db/goals.ts';
import { ensurePlan, setTick } from '../../src/db/actions.ts';
import { saveSubject } from '../../src/db/subjects.ts';
import type { ProfileData } from '../../src/domain/types.ts';
import { shareDays } from '../../src/domain/adopt.ts';
import { isGoalLocked } from '../../src/domain/unlock.ts';
import { xpOf } from '../../src/domain/xp.ts';
import { ctx, data, goal, section, step, tick } from './fixtures.ts';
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
    goals: entry.goals.map((goal) => ({ goal })),
  }));
const MONDAY = '2026-08-24';

it('gives a new child six subjects, resting tests and five routines, without XP', async () => {
  await start({});
  await adoptPack('p', pack, all(await load()), MONDAY);
  const d = await load();
  expect(d.subjects.map((s) => s.key)).toEqual(['de', 'ma', 'en', 'la', 'nawi', 'gewi']);
  const tests = d.goals.filter((g) => g.type !== 'routine');
  expect([tests.length, d.goals.length - tests.length]).toEqual([27, 5]);
  expect(tests.every((g) => g.locked && g.date === null)).toBe(true);
  expect(tests.filter((g) => !isGoalLocked(g, MONDAY))).toHaveLength(2);
  expect(xpOf(d)).toBe(0);
});
const none = [0, 0, 0, 0, 0, 0, 0];
const wish = (perWeek: number) => ({ perWeek, picked: undefined, off: false, several: false });
const half = [wish(2), wish(3), wish(4)];
it.each([
  [
    'spread over an empty week',
    none,
    [
      [0, 2],
      [1, 3, 4],
      [0, 1, 2, 4],
    ],
  ],
  ['on what a full Monday to Wednesday leaves', [2, 2, 2, 0, 0, 0, 0], [[3, 4], [3, 4], []]],
])('puts routines %s', (_, load, days) => {
  expect(shareDays(load, half, 2).map((x) => x.days)).toEqual(days);
});
it('counts the days a family chose before it proposes any', () => {
  const chosen = { ...wish(2), picked: [0, 1] };
  const [first, second] = shareDays(none, [wish(5), chosen], 1);
  expect([first!.days, second!.days, first!.blocked[0]]).toEqual([[2, 3, 4], [0, 1], 'full']);
});
it('gives every routine with several tasks its days, also in a full week', () => {
  const wishes = [5, 5, 5].map((perWeek) => ({ ...wish(perWeek), several: true }));
  const days = (load: (number | null)[]) => shareDays(load, wishes, 1).map((x) => x.days);
  const school = [0, 1, 2, 3, 4];
  expect(days([1, 1, 1, 1, 1, 0, 0])).toEqual([school, school, school]);
  expect(days([null, 0, 0, 0, 0, 0, 0])[0]).toEqual([1, 2, 3, 4]);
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
  await adoptPack('p', pack, all(before), MONDAY);
  const d = await load();
  expect(d.subjects.map((s) => s.name.trim())).toHaveLength(6);
  expect(d.subjects.find((s) => s.id === 'la')!.archived).toBe(false);
  expect(d.goals).toHaveLength(32);
  expect(d.goals.find((g) => g.id === 'g')).toEqual(before.goals[0]);
  expect([d.ticks, xpOf(d)]).toEqual([before.ticks, xpOf(before)]);
  const taken = pack.subjects[1]!.goals.every((g) => hasAlready(d.goals, 'ma', g));
  expect(taken).toBe(true);
  await adoptPack('p', pack, all(d), MONDAY);
  expect(await load()).toEqual(d);
});
it('leaves nothing behind when saving fails halfway', async () => {
  await start({});
  const parts = all(await load());
  const last = parts.at(-1)!;
  last.goals = [...last.goals, { goal: { ...last.goals[0]!.goal, title: 'x'.repeat(501) } }];
  await expect(adoptPack('p', pack, parts, MONDAY)).rejects.toThrow();
  const d = await load();
  expect([d.subjects, d.goals]).toEqual([[], []]);
});
const shelf = () => read((tx) => tx.all('shelf'));
/** The entry in "Fundstücke", which is emptied first. */
async function opened() {
  for (const row of await shelf()) await removePack(row);
  await keepPack(pack);
  return (await shelf())[0]!.id;
}

it('leaves exactly what was there when nothing was used', async () => {
  const [sub] = data().subjects;
  await start({ subjects: [{ ...sub!, id: 'la', key: 'la', name: 'Latein', archived: true }] });
  const id = await opened(),
    before = await load();
  await adoptPack('p', pack, all(before), MONDAY);
  await ensurePlan('p', '2026-09-01');
  await keepPack(pack); // opening it again keeps what was taken over
  await undoAdoption(id, 'p');
  expect(await load()).toEqual(before);
  expect((await shelf())[0]!.adopted).toEqual([]);
});
it('keeps what was ticked or changed, also in a changed subject, and all XP', async () => {
  await start({});
  const id = await opened();
  await adoptPack('p', pack, all(await load()), MONDAY);
  const { goals, subjects } = await load();
  const ticked = goals[0]!,
    dated = goals.find((g) => g.subjectId !== ticked.subjectId)!;
  const step = ticked.sections[0]!.steps[0]!;
  const ref = { goalId: ticked.id, stepId: step.id, taskId: step.tasks[0]!.id };
  await setTick('p', ctx('2026-09-01'), ref, true);
  await new Promise((done) => setTimeout(done, 2));
  await saveGoal({ ...dated, date: '2026-09-25' });
  const renamed = subjects.find((s) => ![ticked.subjectId, dated.subjectId].includes(s.id))!;
  await saveSubject({ ...renamed, name: 'Unser Fach' });
  const xp = xpOf(await load());
  await undoAdoption(id, 'p');
  const d = await load(),
    ids = (list: { id?: string }[]) => list.map((x) => x.id).sort();
  expect(ids(d.goals)).toEqual(ids([ticked, dated]));
  expect(ids(d.subjects)).toEqual([ticked.subjectId, dated.subjectId, renamed.id].sort());
  expect([xpOf(d), xp > 0]).toEqual([xp, true]);
});
