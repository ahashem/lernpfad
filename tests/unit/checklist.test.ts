import { describe, expect, it } from 'vitest';
import {
  keepProgress,
  mergeChecklist,
  parseChecklist,
  sectionsToText,
} from '../../src/domain/checklist.ts';
import { id, section, step } from './fixtures.ts';

const parse = (t: string, books = [{ title: 'Buch', kind: '' }]) => parseChecklist(t, books, id);

describe('paste', () => {
  it('reads sections, tasks and examples', () => {
    const [a] = parse('# Eins\nSchritt | Buch: S. 12; Zweite: x | Bsp\n\n# Zwei\nNur Titel');
    expect(a!.title).toBe('Eins');
    expect(a!.steps[0]).toMatchObject({
      title: 'Schritt',
      example: 'Bsp',
      tasks: [{ book: 'Buch', text: 'S. 12' }, { text: 'Zweite: x' }],
    });
    expect(parse('ohne Abschnitt')[0]!.title).toBe('');
    expect(parse('')).toEqual([]);
  });
  it('makes a line without tasks one task of its own, so it can be planned for today', () => {
    const [topics] = parse('Brüche\nWinkel');
    expect(topics!.steps.map((s) => s.tasks)).toMatchObject([
      [{ text: 'Brüche' }],
      [{ text: 'Winkel' }],
    ]);
    const renamed = mergeChecklist([topics!], parse('Bruchrechnung\nWinkel')).sections[0]!;
    expect(renamed.steps[0]!.tasks).toEqual([
      { id: topics!.steps[0]!.tasks[0]!.id, text: 'Bruchrechnung' },
    ]);
  });
  it('round-trips without losing an ID', () => {
    const old = parse('# A\nx | Buch: S. 1; y | z\nw\n# B\nv | u');
    const m = mergeChecklist(old, parse(sectionsToText(old)));
    expect(m.sections).toEqual(old);
    expect(m).toMatchObject({ kept: 3, added: 0, removed: 0 });
  });
});

describe('merge', () => {
  const old = [section('A', [step('a'), step('b'), step('c')]), section('B', [step('d')])];
  const text = sectionsToText(old);
  const ids = (m: ReturnType<typeof mergeChecklist>) =>
    m.sections.map((s) => s.steps.map((x) => x.id));
  it('treats a single changed title as renamed', () => {
    const m = mergeChecklist(old, parse(text.replace('Title b', 'Fixed')));
    expect(ids(m)).toEqual([['a', 'b', 'c'], ['d']]);
    expect(m).toMatchObject({ kept: 4, added: 0, removed: 0 });
    expect(m.sections[0]!.steps[1]!.title).toBe('Fixed');
  });
  it('follows a title that moved, also to another section', () => {
    const m = mergeChecklist(
      old,
      parse('# Section A\nTitle c\nTitle a\n# Section B\nTitle d\nTitle b'),
    );
    expect(ids(m)).toEqual([
      ['c', 'a'],
      ['d', 'b'],
    ]);
  });
  it('counts new and removed steps', () => {
    const m = mergeChecklist(old, parse('# Section A\nTitle a\nTitle b\nTitle c\nNeu'));
    expect(m).toMatchObject({ kept: 3, added: 1, removed: 1 });
  });
  it('keeps task IDs when the wording changes', () => {
    const m = mergeChecklist(old, parse(text.replace('Task a 2', 'Typo fixed')));
    expect(m.sections[0]!.steps[0]!.tasks.map((t) => t.id)).toEqual(['at1', 'at2']);
  });
  it('archives removed steps and tasks that carry progress', () => {
    const next = [section('A', [step('a', 1), step('c')])];
    const out = keepProgress(old, next, { steps: new Set(['b']), tasks: new Set(['at2']) });
    expect(out[0]!.steps.map((s) => [s.id, !!s.archived])).toEqual([
      ['a', false],
      ['c', false],
      ['b', true],
    ]);
    expect(out[0]!.steps[0]!.tasks[1]).toMatchObject({ id: 'at2', archived: true });
    expect(keepProgress(old, [], { steps: new Set(['d']), tasks: new Set() })).toHaveLength(1);
  });
});
