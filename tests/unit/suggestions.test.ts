import { expect, it } from 'vitest';
import official from '../../public/packs/official.json';
import { checkPack } from '../../src/db/pack.ts';
import { schoolTypes } from '../../src/domain/schoolType.ts';
import {
  offersTopics,
  suggestionsFor,
  tickList,
  toggleTopic,
  withTextbook,
} from '../../src/domain/suggestions.ts';
import { SCHOOL_TYPES, type Goal, type SchoolType, type Section } from '../../src/domain/types.ts';
import { goal } from './fixtures.ts';

const topics = (grade: number, region: string, schoolType?: SchoolType) =>
  suggestionsFor(official, { grade, region, schoolType });

it('suggests each child in Berlin or Brandenburg the topics of its own Klasse', () => {
  const firstMaths = (grade: number, region: string) =>
    topics(grade, region).get('ma')?.books[0]!.topics[0];
  const found = [5, 6, 7, 8, 9, 10].map((grade) => firstMaths(grade, 'DE-BB'));
  expect(found).toEqual([
    'Große Zahlen, Runden, Größen und Diagramme',
    'Brüche vergleichen, addieren und subtrahieren',
    'Mit positiven und negativen Zahlen rechnen',
    'Terme mit Variablen und Gleichungen',
    'Wurzeln und reelle Zahlen',
    'Seiten und Winkel in Dreiecken berechnen',
  ]);
  expect([firstMaths(11, 'DE-BE'), firstMaths(8, 'DE-BY')]).toEqual([undefined, undefined]);
});

it('shows Gymnasium topics without an answer, and Grundschule children their own', () => {
  const maths = (schoolType?: SchoolType) =>
    topics(6, 'DE-BB', schoolType).get('ma')?.books[0]!.topics[0];
  const gym = 'Brüche vergleichen, addieren und subtrahieren';
  const primary = 'Brüche erweitern, kürzen, vergleichen, addieren und subtrahieren';
  const found = [undefined, 'gymnasium', 'grundschule', 'other'] as const;
  expect(found.map(maths)).toEqual([gym, gym, primary, undefined]);
});

it('gives a child at another school from Klasse 7 the topics of its own state', () => {
  const maths = (region: string) => topics(9, region, 'other').get('ma')!.books[0]!.topics;
  expect(maths('DE-BE')).toContain('Hochzahlen und Wurzeln');
  expect(maths('DE-BB')).toContain('Mit Hochzahlen und Wurzelzeichen rechnen');
});

it('offers the Grundschule up to Klasse 6 in Berlin and Brandenburg, and to Klasse 4 elsewhere', () => {
  const offered = (grade: number, region: string | null) =>
    schoolTypes({ grade, region }).includes('grundschule');
  expect([offered(6, 'DE-BE'), offered(6, null), offered(7, 'DE-BB')]).toEqual([true, true, false]);
  expect([offered(5, 'DE-BY'), schoolTypes({ grade: 4, region: 'DE-BY' })]).toEqual([false, []]);
});

it('ships only entries that pass the pack rules, with topics and no tests or routines', () => {
  for (const { schoolType, pack } of official) {
    expect(SCHOOL_TYPES).toContain(schoolType);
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
