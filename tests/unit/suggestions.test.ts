import { expect, it, vi } from 'vitest';
import {
  offersTopics,
  suggestionsFor,
  tickList,
  toggleTopic,
  withTextbook,
} from '../../src/domain/suggestions.ts';
import type { Goal, Section } from '../../src/domain/types.ts';
import { goal } from './fixtures.ts';

it('suggests topics only when switched on, for Klasse 5 in Berlin or Brandenburg', () => {
  const found = (grade: number, region: string) => !!suggestionsFor({ grade, region }, 'ma');
  expect(found(5, 'DE-BB')).toBe(false);
  vi.stubEnv('LERNPFAD_PACKS', 'on');
  expect([found(5, 'DE-BB'), found(6, 'DE-BB'), found(5, 'DE-BY')]).toEqual([true, false, false]);
});

it('lists the topics of an English test once its textbook is chosen, and lets it change', () => {
  vi.stubEnv('LERNPFAD_PACKS', 'on');
  const list = (books: { title: string; kind: string }[]) =>
    tickList({ grade: 5, region: 'DE-BE' }, { key: 'en', books }, 'exam')!;
  const { textbooks, chosen } = list([]);
  expect(chosen).toBeUndefined();
  const own = { title: 'Workbook', kind: '' };
  const books = withTextbook(
    withTextbook([own], textbooks, textbooks[0]!),
    textbooks,
    textbooks[1]!,
  );
  expect(books).toEqual([own, { title: textbooks[1], kind: '' }]);
  expect(list(books).chosen!.textbook).toBe(textbooks[1]);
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

it('offers topics only on a test ahead that still has the general steps', () => {
  vi.stubEnv('LERNPFAD_PACKS', 'on');
  const offers = (patch: Partial<Goal>) =>
    offersTopics(
      goal('g', [], { placeholder: true, date: '2027-01-20', ...patch }),
      { grade: 5, region: 'DE-BE' },
      { key: 'ma', books: [] },
      '2026-12-23',
    );
  expect([offers({}), offers({ placeholder: false }), offers({ date: '2026-12-22' })]).toEqual([
    true,
    false,
    false,
  ]);
});
