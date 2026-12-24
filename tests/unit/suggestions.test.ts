import { expect, it } from 'vitest';
import official from '../../public/packs/official.json';
import { checkPack } from '../../src/db/pack.ts';
import {
  offersTopics,
  suggestionsFor,
  tickList,
  toggleTopic,
  withTextbook,
} from '../../src/domain/suggestions.ts';
import type { Goal, Section } from '../../src/domain/types.ts';
import { goal } from './fixtures.ts';

const topics = (grade: number, region: string) => suggestionsFor(official, { grade, region });

it('suggests topics for Klasse 5 in Berlin or Brandenburg only', () => {
  const found = [topics(5, 'DE-BE'), topics(5, 'DE-BB'), topics(6, 'DE-BB'), topics(5, 'DE-BY')];
  expect(found.map((x) => x.has('ma'))).toEqual([true, true, false, false]);
});

it('ships only entries that pass the pack rules, with topics and no tests or routines', () => {
  for (const { pack } of official) {
    const subjects = pack.subjects.map((x) => ({ ...x, goals: [] }));
    // Equal, so that no misspelt field is dropped unnoticed.
    expect(checkPack(pack)).toEqual({ ...pack, subjects });
  }
});

it('lists the topics of an English test once its textbook is chosen, and lets it change', () => {
  const list = (books: { title: string; kind: string }[]) =>
    tickList(topics(5, 'DE-BE'), { key: 'en', books }, 'exam')!;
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
  const offers = (patch: Partial<Goal>) =>
    offersTopics(
      topics(5, 'DE-BE'),
      goal('g', [], { placeholder: true, date: '2027-01-20', ...patch }),
      { key: 'ma', books: [] },
      '2026-12-23',
    );
  expect([offers({}), offers({ placeholder: false }), offers({ date: '2026-12-22' })]).toEqual([
    true,
    false,
    false,
  ]);
});
