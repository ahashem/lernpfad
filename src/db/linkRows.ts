/**
 * A pack as a link carries it: lists in a fixed order instead of named fields, and nothing the
 * reader can work out. A missing value is null, or nothing at the end of a list. The order is part
 * of the link version.
 */
import { linkWords } from '../i18n/de/linkWords.ts';
import { PACK_FORMAT, PACK_VERSION, type Pack, type PackGoal } from './packSchema.ts';

const TYPES = ['exam', 'vocab', 'test', 'project', 'routine', 'other', 'presentation'] as const;
const KINDS = ['learn', 'mock', 'review'] as const;
const REPEATS = ['once', 'daily', 'weekly'] as const;
/** Stands for a text that the reader has just above, or in the word list. */
const SAME = 0;

type Section = NonNullable<PackGoal['sections']>[number];
type Step = Section['steps'][number];
type Task = Step['tasks'][number];
type Book = NonNullable<Pack['subjects'][number]['books']>[number];

const names: Partial<Record<string, string>> = linkWords.names;

const trim = (row: unknown[]) => {
  while (row.length && row.at(-1) === undefined) row.pop();
  return row;
};
const at = <T>(list: readonly T[], value: T | undefined) =>
  value === undefined ? undefined : list.indexOf(value);
/** Only what is there. */
const given = <T extends object>(fields: T): T =>
  Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== null && v !== undefined)) as T;
const same = (text: string, above: string) => (text === above ? SAME : text);
/** Zod checks the whole pack afterwards, so no list is checked here. */
const list = (row: unknown) => (row ?? []) as unknown[];

const taskRow = (task: Task, step: string, books: readonly Book[]) => {
  const book = books.findIndex((b) => b.title === task.book);
  return trim([same(task.text, step), book < 0 ? task.book : book, task.minutes]);
};
function stepRow(step: Step, goal: string, books: readonly Book[]) {
  const tasks = step.tasks.map((task) => taskRow(task, step.title, books));
  const [only] = tasks;
  // Most steps have one task in their own words.
  const plain = tasks.length === 1 && only!.length === 1 && only![0] === SAME;
  return trim([
    same(step.title, goal),
    plain ? undefined : tasks,
    step.kind === 'learn' ? undefined : at(KINDS, step.kind),
    step.hint,
    step.example,
    step.hidden === undefined ? undefined : Number(step.hidden),
  ]);
}

export function toRows(pack: Pack): unknown[] {
  return trim([
    pack.title,
    pack.grade,
    ...pack.subjects.map(({ key, name, books = [], topics, goals }) => {
      let before = 0;
      return trim([
        key,
        key !== undefined && names[key] === name ? SAME : name,
        books.length ? books.map((b) => trim([b.title, b.kind || undefined])) : undefined,
        topics,
        ...goals.map((goal) => {
          // Weeks count on from the goal before.
          const week = goal.week === undefined ? undefined : goal.week - before;
          before = goal.week ?? before;
          return trim([
            at(TYPES, goal.type),
            goal.title,
            week,
            goal.perWeek,
            at(REPEATS, goal.repeat),
            goal.typeLabel,
            goal.source,
            goal.sections?.map((s) => [
              same(s.title, goal.title),
              ...s.steps.map((step) => stepRow(step, goal.title, books)),
            ]),
          ]);
        }),
      ]);
    }),
  ]);
}

const back = (text: unknown, above: unknown) => (text === SAME ? above : text);

function stepFrom(row: unknown, goal: unknown, books: readonly Book[]) {
  const [first, tasks, kind, hint, example, hidden] = list(row);
  const title = back(first, goal);
  return given({
    title,
    kind: kind === null || kind === undefined ? undefined : KINDS[kind as number],
    hint,
    example,
    hidden: hidden === null || hidden === undefined ? undefined : hidden === 1,
    tasks: list(tasks ?? [[SAME]]).map((task) => {
      const [text, book, minutes] = list(task);
      const named = typeof book === 'number' ? books[book]?.title : book;
      return given({ text: back(text, title), book: named, minutes });
    }),
  });
}

/** What comes out is unchecked. Throws if the rows are of no pack at all. */
export function fromRows(rows: unknown): unknown {
  const [title, grade, ...subjects] = list(rows);
  return given({
    format: PACK_FORMAT,
    version: PACK_VERSION,
    title,
    grade,
    subjects: subjects.map((row) => {
      const [key, name, bookRows, topics, ...goals] = list(row);
      const books = list(bookRows).map((book) => {
        const [bookTitle, kind] = list(book);
        return { title: bookTitle as string, kind: (kind ?? '') as string };
      });
      let before = 0;
      return given({
        key,
        name: name === SAME ? names[key as string] : name,
        books: books.length ? books : undefined,
        topics,
        goals: goals.map((goal) => {
          const [type, goalTitle, week, perWeek, repeat, typeLabel, source, sections] = list(goal);
          if (typeof week === 'number') before += week;
          return given({
            type: TYPES[type as number],
            title: goalTitle,
            week: typeof week === 'number' ? before : undefined,
            perWeek,
            repeat: typeof repeat === 'number' ? REPEATS[repeat] : undefined,
            typeLabel,
            source,
            sections: sections
              ? list(sections).map((section) => {
                  const [name, ...steps] = list(section);
                  return {
                    title: back(name, goalTitle),
                    steps: steps.map((step) => stepFrom(step, goalTitle, books)),
                  };
                })
              : undefined,
          });
        }),
      });
    }),
  });
}
