import { randomBytes } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { makePack, mentions, packLink, readPack } from '../../src/db/pack.ts';
import { data, goal, section, step } from './fixtures.ts';

/** A link as version 1 of the app sent it. It has to open for good. */
const VERSION_1 =
  '1.eJxtTz1LA0EQ_Svy6hW8wmY7a9FGO7GYbF4u691-sDMnCSH_PWxyIoJMNe-Td8KutCQGD5ORSpNaeV8lTHD4ZtNYMvzgYNFmwuOdancDHMYis8J_nKDL5ovBnnmERxLbE-4HfJXUXS8rasfaXx4k4b_MJlvCPzpoWVroXI9isFjyrezXE-erR431L_UW9i3aLXGKeQuPmdJybxSdVjEPffXTshtlw6s2xbwYFX54OH-udwFoOV3H';

const { profile, subjects } = data();
profile.nickname = 'secret-name';
const mine = goal('secret-id', [section('A', [step('a1'), step('a2', 1, { archived: true })])], {
  title: 'Test 1',
  target: 'secret-target',
  date: '2027-01-20',
  resultNote: 'secret-note',
});
const pack = makePack(mine, subjects[0]!, profile);
const code = (value: unknown) => `1.${deflateSync(JSON.stringify(value)).toString('base64url')}`;

it('carries the checklist and nothing about the child', async () => {
  const link = await packLink(pack, 'https://example.org/');
  const read = await readPack(link.split('#/pack/')[1]!);
  expect(read.sections[0]!.steps.map((s) => s.title)).toEqual(['Title a1']);
  expect(JSON.stringify([pack, read])).not.toMatch(/secret|2027|a2/);
});
it('still opens a link of version 1', async () => {
  await expect(readPack(VERSION_1)).resolves.toMatchObject({ title: 'Test 1', grade: 5 });
});
it.each([
  ['newer', 'a later way of writing links', '2.abc'],
  ['newer', 'a later pack version', code({ ...pack, version: 2 })],
  ['newer', 'several goals', code({ ...pack, goals: [...pack.goals, ...pack.goals] })],
  ['format', 'another format', code({ ...pack, format: 'other' })],
  ['broken', 'a cut link', VERSION_1.slice(0, -20)],
  [
    'broken',
    'a goal without steps',
    code({ ...pack, goals: [{ ...pack.goals[0], sections: [] }] }),
  ],
  ['size', 'too much once unpacked', code(' '.repeat(200_001))],
  ['size', 'too long a link', `1.${'a'.repeat(32_000)}`],
])('refuses with "%s": %s', async (error, _, link) => {
  await expect(readPack(link)).rejects.toThrow(error);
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
  expect(mentions(pack.goals[0]!, word)).toBe(found);
});
it('does not send what would make too long a link', async () => {
  const hint = () => randomBytes(300).toString('base64');
  const steps = Array.from({ length: 30 }, (_, i) => step(`s${i}`, 1, { hint: hint() }));
  const long = makePack(goal('g', [section('A', steps)]), subjects[0]!, profile);
  await expect(packLink(long, '')).rejects.toThrow('size');
});
