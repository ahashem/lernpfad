import { describe, expect, it } from 'vitest';
import {
  keepProgress,
  mergeChecklist,
  parseChecklist,
  sectionsToText,
} from '../../src/domain/checklist.ts';
import { takeLine } from '../../src/domain/pasteText.ts';
import { id, section, step } from './fixtures.ts';

const parse = (t: string, books = [{ title: 'Buch', kind: '' }]) =>
  parseChecklist(t, books, id).sections;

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

/** What a pasted text becomes, in the app's own format, and what is left for the person to check. */
const reshape = (text: string) => {
  const { sections, asides } = parseChecklist(text, [], id);
  return [sectionsToText(sections).split('\n'), asides.map((x) => x.text)];
};

describe('any pasted text', () => {
  it.each([
    [
      'a class chat message with the topics in one line',
      '[12.01.27, 18:03] Frau Beispiel: Hallo zusammen, wir schreiben am 22.1. Mathe. Themen: Brüche (kürzen, erweitern), Winkel messen S. 48, Nr. 1+2, Flächen. Viele Grüße',
      ['# ', 'Brüche (kürzen, erweitern) |', 'Winkel messen | S. 48, Nr. 1+2', 'Flächen |'],
      ['Hallo zusammen, wir schreiben am 22.1. Mathe. Themen:', 'Viele Grüße'],
    ],
    [
      "a teacher's list with headings, numbers and page lines",
      'Liebe Eltern,\ndie Mathearbeit ist am Freitag.\n\nGrammatik:\n1. Zeitformen (Buch S. 12-14)\n2. Satzglieder\nAH S. 9\n3. Fabeln S. 4\nSprachbuch S. 5\n\nS. 20\nBitte Zirkel mitbringen.\nLG',
      [
        '# Grammatik',
        'Zeitformen | Buch S. 12-14',
        'Satzglieder | AH S. 9',
        'Fabeln | S. 4',
        'Sprachbuch S. 5 |',
        'S. 20 |',
      ],
      ['Liebe Eltern,', 'die Mathearbeit ist am Freitag.', 'Bitte Zirkel mitbringen.', 'LG'],
    ],
    [
      'a self-rating sheet copied from a photo',
      '☐ Ich kann Brüche kürzen.\tS. 48\t++ + - --\n• Ich kann 3 + 4 rechnen ☺ 😐 ☹\n----',
      ['# ', 'Ich kann Brüche kürzen. | S. 48', 'Ich kann 3 + 4 rechnen |'],
      [],
    ],
    [
      'topics that only look like numbering, a date or a greeting',
      '2. Weltkrieg\n19. Jahrhundert\n1.2. Terme\nHinduismus\nArbeit und Energie\nVokabeln Unit 3 (S. 180) lernen',
      [
        '# ',
        '2. Weltkrieg |',
        '19. Jahrhundert |',
        '1.2. Terme |',
        'Hinduismus |',
        'Arbeit und Energie |',
        'Vokabeln Unit 3 (S. 180) lernen |',
      ],
      [],
    ],
    [
      'an exported chat with the topics in one line',
      '12.01.27, 18:05 - Papa Beispiel: Klassenarbeitsthemen Deutsch: Fabel, Merkmale einer Fabel.\n12.01.27, 18:06 - Mama Beispiel: Danke!',
      ['# Klassenarbeitsthemen Deutsch', 'Fabel |', 'Merkmale einer Fabel |'],
      ['Danke!'],
    ],
    ['a heading without topics', 'Themen:\nViel Erfolg', [''], ['Themen', 'Viel Erfolg']],
  ])('reads %s', (_, text, steps, asides) => {
    expect(reshape(text)).toEqual([steps, asides]);
  });
  it('takes a line that was left out as a step when the person says so', () => {
    const text = 'Themen: Brüche, Winkel. Viel Erfolg';
    const { line } = parseChecklist(text, [], id).asides[0]!;
    expect(reshape(takeLine(text, line))).toEqual([
      ['# Themen', 'Brüche |', 'Winkel |', 'Viel Erfolg |'],
      [],
    ]);
  });
  it('never reads a saved title as pasted text, so its progress stays', () => {
    const old = [
      section('Danke:', [step('a', 1, { title: 'Klausur am 1.2.2027' }), step('b', 0)]),
      section('B', [step('c', 0, { title: '- 1. Text, S. 12' })]),
    ];
    expect(mergeChecklist(old, parse(sectionsToText(old)))).toMatchObject({ kept: 3, added: 0 });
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
