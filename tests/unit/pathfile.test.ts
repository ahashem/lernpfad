import { expect, it } from 'vitest';
import { exportPath, goalFromPath, readPath } from '../../src/db/pathfile.ts';
import { data, goal, section, step } from './fixtures.ts';

const { profile, subjects } = data();
profile.nickname = 'secret-name';
const mine = goal(
  'secret-id',
  [section('A', [step('a1'), step('a3', 0), step('a2', 1, { archived: true })])],
  {
    title: 'Test 1',
    target: 'secret-target',
    date: '2027-01-20',
    resultNote: 'secret-note',
  },
);
const text = JSON.stringify(exportPath(mine, subjects[0]!, profile));

it('shares the checklist and nothing about the child', () => {
  expect(text).toContain('Task a1 1');
  expect(text).not.toMatch(/secret|2027|a2/);
});
it('becomes a new goal with new IDs and no progress', async () => {
  const copy = goalFromPath(await readPath(new Blob([text])), 'p2', 's2', null);
  expect(copy).toMatchObject({ profileId: 'p2', subjectId: 's2', title: mine.title });
  expect(copy.id).not.toBe(mine.id);
  expect(copy.sections[0]!.steps.map((s) => s.title)).toEqual(['Title a1', 'Title a3']);
  expect(copy.sections[0]!.steps[1]!.tasks).toMatchObject([{ text: 'Title a3' }]);
});
it.each([
  ['json', 'no json'],
  ['format', '{"format":"other"}'],
  ['newer', '{"format":"lernpfad-path","version":99}'],
  ['broken', '{"format":"lernpfad-path","version":1,"goal":{"sections":[]}}'],
  ['size', ' '.repeat(1_000_001)],
])('refuses a file with the problem "%s"', async (code, content) => {
  await expect(readPath(new Blob([content]))).rejects.toThrow(code);
});
