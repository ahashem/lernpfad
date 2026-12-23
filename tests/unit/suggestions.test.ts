import { expect, it, vi } from 'vitest';
import { suggestionsFor, toggleTopic } from '../../src/domain/suggestions.ts';
import type { Section } from '../../src/domain/types.ts';

it('suggests topics only when switched on, for Klasse 5 in Berlin or Brandenburg', () => {
  const found = (grade: number, region: string) => !!suggestionsFor({ grade, region }, 'ma');
  expect(found(5, 'DE-BB')).toBe(false);
  vi.stubEnv('LERNPFAD_PACKS', 'on');
  expect([found(5, 'DE-BB'), found(6, 'DE-BB'), found(5, 'DE-BY')]).toEqual([true, false, false]);
});

let id = 0;
const options = {
  topics: ['A', 'B'],
  saved: [] as Section[],
  heading: 'H',
  newId: () => `${id++}`,
};
const titles = (sections: Section[]) => sections.flatMap((x) => x.steps.map((y) => y.title));

it('keeps ticked topics in the order of the list and removes unticked ones', () => {
  const both = toggleTopic(toggleTopic([], 'B', options), 'A', options);
  expect(titles(both)).toEqual(['A', 'B']);
  expect(titles(toggleTopic(both, 'A', options))).toEqual(['B']);
});

it('gives a topic that is ticked again its saved step, so no progress is lost', () => {
  const saved = toggleTopic([], 'A', options);
  const again = toggleTopic([], 'A', { ...options, saved });
  expect(again[0]!.steps[0]!.id).toBe(saved[0]!.steps[0]!.id);
});
