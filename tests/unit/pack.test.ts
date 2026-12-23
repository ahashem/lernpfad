import { randomBytes } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { makePack } from '../../src/db/makePack.ts';
import {
  checkPack,
  linkCode,
  mentions,
  packLink,
  readPack,
  readPackFile,
  singleGoal,
} from '../../src/db/pack.ts';
import { exportPath } from '../../src/db/pathfile.ts';
import { data, goal, section, step } from './fixtures.ts';
import { halfYear } from './halfYear.ts';

/** A link as version 1 of the app sent it. It has to open for good. */
const { profile, subjects } = data();
profile.nickname = 'secret-name';
const mine = goal('secret-id', [section('A', [step('a1'), step('a2', 1, { archived: true })])], {
  title: 'Test 1',
  target: 'secret-target',
  date: '2027-01-20',
  resultNote: 'secret-note',
});
const pack = makePack({ profile, subjects }, [mine]);
const code = (value: unknown) => `1.${deflateSync(JSON.stringify(value)).toString('base64url')}`;

const link = `1.${deflateSync(JSON.stringify(halfYear)).toString('base64url')}`;
const first = pack.subjects[0]!;
const several = (n: number) => ({
  ...pack,
  subjects: [{ ...first, goals: Array.from({ length: n }, () => first.goals[0]!) }],
});

it('carries the checklist and nothing about the child', async () => {
  const sent = await packLink(pack, 'https://example.org/');
  const read = await readPack(sent.split('#/pack/')[1]!);
  expect(read).toEqual(pack);
  expect(singleGoal(read)!.sections[0]!.steps.map((s) => s.title)).toEqual(['Title a1']);
  expect(JSON.stringify(read)).not.toMatch(/secret|2027|a2/);
});
it('reads a half year with every test and routine, and takes over none as a single one', async () => {
  const read = await readPack(link);
  expect(read.subjects).toHaveLength(7);
  expect(read.subjects.flatMap((s) => s.goals)).toHaveLength(32);
  expect(singleGoal(read)).toBeNull();
});
it('gives a single test without steps the general ones', () => {
  const bare = { ...first.goals[0]!, sections: undefined };
  const read = checkPack({ ...pack, subjects: [{ goals: [bare] }] });
  expect(singleGoal(read)!.sections.length).toBeGreaterThan(0);
});
it('drops a date that was typed in by hand', () => {
  const dated = { ...first.goals[0]!, date: '2027-01-20' };
  const read = checkPack({ ...pack, subjects: [{ ...first, goals: [dated] }] });
  expect(JSON.stringify(read)).not.toContain('2027');
});
it.each([
  ['newer', 'a later way of writing links', '2.abc'],
  ['newer', 'a later pack version', code({ ...pack, version: 2 })],
  ['format', 'another app', code({ ...pack, format: 'other' })],
  ['format', 'a backup', code({ format: 'lernpfad-backup', version: 1 })],
  ['broken', 'a cut link', link.slice(0, -20)],
  ['broken', 'nothing to take', code(several(0))],
  [
    'broken',
    'a goal without steps',
    code({ ...pack, subjects: [{ goals: [{ ...first.goals[0], sections: [] }] }] }),
  ],
  ['limits', '201 tests', code(several(201))],
  ['limits', 'a text of 501 characters', code({ ...pack, title: 'x'.repeat(501) })],
  ['size', 'too much once unpacked', code(' '.repeat(200_001))],
  ['size', 'too long a link', `1.${'a'.repeat(32_000)}`],
])('refuses with "%s": %s', async (error, _, bad) => {
  await expect(readPack(bad)).rejects.toThrow(error);
});
it('leaves the query of the page out of the link', async () => {
  const link = await packLink(pack, 'https://example.org/app/?fbclid=abc#/ziele');
  expect(link).toMatch(/^https:\/\/example\.org\/app\/#\/pack\/1\./);
});
it.each([
  ['Title', true],
  ['Ex', false],
  ['Kind', false],
])('finds the nickname %s in the texts only: %s', (word, found) => {
  expect(mentions(pack, word)).toBe(found);
});
it('does not send what would make too long a link', async () => {
  const hint = () => randomBytes(300).toString('base64');
  const steps = Array.from({ length: 30 }, (_, i) => step(`s${i}`, 1, { hint: hint() }));
  const long = makePack({ profile, subjects }, [goal('g', [section('A', steps)])]);
  await expect(packLink(long, '')).rejects.toThrow('size');
});
it('finds the code of a link inside a pasted message', () => {
  expect(linkCode('Schau mal: https://example.org/#/pack/1.ab-c_D. Lieb, Jo')).toBe('1.ab-c_D');
  expect(linkCode('https://example.org/#/ziele')).toBeNull();
});
it('opens an old path file as a pack with its one test', async () => {
  const old = JSON.stringify(exportPath(mine, subjects[0]!, profile));
  const read = await readPackFile(new Blob([old]));
  expect(singleGoal(read)).toEqual(singleGoal(pack));
});
