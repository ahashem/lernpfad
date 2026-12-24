/**
 * A pack as a link carries it: lists in a fixed order instead of named fields, and nothing the
 * reader can work out. A missing value is null, or nothing at the end of a list. The order is part
 * of the link version.
 *
 * One line each: first the pack, then each subject behind a `#`, followed by its goals. What is
 * common is written shorter than its list: `1,3,Title` for a title with its week, `*2,1,Title` for
 * a routine, `#ma` or `#en|Book` for a subject of the app.
 */
import { templateSections } from '../config/templates.ts';
import { linkTitles } from '../i18n/de/linkTitles.ts';
import { linkWords } from '../i18n/de/linkWords.ts';
import { PACK_FORMAT, PACK_VERSION, type Pack, type PackGoal } from './packSchema.ts';

const TYPES = ['exam', 'vocab', 'test', 'project', 'routine'] as const;
const KINDS = ['learn', 'mock', 'review'] as const;
const REPEATS = ['once', 'daily', 'weekly'] as const;
/** Stands for a text that the reader has just above, or in the word list. */
const SAME = 0;
/** Stands for the one step of a routine in the words of its title, with the minutes it names. */
const AS_TITLED = 0;
/** A run of counted titles is at most as long as a pack has weeks. */
const RUN = 60;

type Section = NonNullable<PackGoal['sections']>[number];
type Step = Section['steps'][number];
type Task = Step['tasks'][number];
type Book = NonNullable<Pack['subjects'][number]['books']>[number];

const names: Partial<Record<string, string>> = linkWords.names;
const words: Partial<Record<string, readonly string[]>> = linkTitles.words;
const minutesIn = (title: string) => {
  const found = linkTitles.minutes.exec(title);
  return found ? Number(found[1]) : undefined;
};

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

const sectionRows = (
  sections: NonNullable<PackGoal['sections']>,
  goal: string,
  books: readonly Book[],
) => sections.map((s) => [same(s.title, goal), ...s.steps.map((x) => stepRow(x, goal, books))]);

/** Nothing for the app's standard steps, which the reader has. Routines differ by class. */
function stepsRow({ type, title, sections }: PackGoal, books: readonly Book[]): unknown {
  if (!sections) return undefined;
  const sent = JSON.stringify(sectionRows(sections, title, books));
  if (type === 'routine') {
    const titled = [[SAME, trim([SAME, [trim([SAME, undefined, minutesIn(title)])]])]];
    const plain = [[SAME, trim([SAME, undefined])]];
    const usual = minutesIn(title) === undefined ? plain : titled;
    return sent === JSON.stringify(usual) ? AS_TITLED : JSON.parse(sent);
  }
  const standard = templateSections(type, () => '');
  return sent === JSON.stringify(sectionRows(standard, title, books))
    ? undefined
    : JSON.parse(sent);
}

/** A counted title as its word, its number and the rest, in the place of type and title. */
function titleRow({ type, title }: PackGoal, count: Map<string, number>) {
  const next = (count.get(type) ?? 0) + 1;
  for (const [at, word] of (words[type] ?? []).entries()) {
    for (const [mode, start] of [`${word} ${next}`, word].entries()) {
      const rest = title.startsWith(`${start}: `) ? title.slice(start.length + 2) : '';
      if (title !== start && !rest) continue;
      if (mode === 0) count.set(type, next);
      return [TYPES.indexOf(type) + TYPES.length * (1 + 2 * at + mode), rest];
    }
  }
  return [TYPES.indexOf(type), title];
}

function goalRows(goals: readonly PackGoal[], books: readonly Book[]) {
  const count = new Map<string, number>();
  let before = 0;
  return goals.map((goal) => {
    // Weeks count on from the goal before.
    const week = goal.week === undefined ? undefined : goal.week - before;
    before = goal.week ?? before;
    return trim([
      ...titleRow(goal, count),
      week,
      goal.perWeek,
      at(REPEATS, goal.repeat),
      goal.typeLabel,
      goal.source,
      stepsRow(goal, books),
    ]);
  });
}

/** Whether a row is only a numbered title and its week, like "Vokabeltest 3" in week 6. */
const counted = (row: unknown[]) =>
  row.length === 3 && row[1] === '' && Math.floor((row[0] as number) / TYPES.length) % 2 === 1;

/** Three or more of them, equally far apart, become one row. */
function inRuns(rows: unknown[][]): unknown[][] {
  const out: unknown[][] = [];
  for (let i = 0; i < rows.length;) {
    const first = rows[i]!;
    const next = JSON.stringify(rows[i + 1]);
    let size = 1;
    if (counted(first) && rows[i + 1]?.[0] === first[0] && counted(rows[i + 1]!))
      while (size < RUN && JSON.stringify(rows[i + size]) === next) size++;
    if (size > 2) out.push([first[0], [size, rows[i + 1]![2]], first[2]]);
    else out.push(first);
    i += size > 2 ? size : 1;
  }
  return out;
}

/** Whether a text can stand in a line as it is. */
const bare = (text: unknown) => JSON.stringify(text) === `"${text as string}"`;

function goalLine(row: unknown[]) {
  const [code, title, week, perWeek, repeat, typeLabel, source, steps] = row as [
    number,
    string,
    ...(number | undefined)[],
  ];
  if (bare(title)) {
    if (row.length <= 3) return `${code},${week ?? ''},${title}`;
    const usual = [week, typeLabel, source].every((x) => x === undefined);
    if (code === TYPES.indexOf('routine') && usual && steps === AS_TITLED)
      return `*${perWeek ?? ''},${repeat ?? ''},${title}`;
  }
  return JSON.stringify(row);
}

function subjectLines({ key, name, books = [], topics, goals }: Pack['subjects'][number]) {
  const own = key !== undefined && names[key] === name;
  const head = trim([
    key,
    own ? SAME : name,
    books.length ? books.map((b) => trim([b.title, b.kind || undefined])) : undefined,
    topics,
  ]);
  // `#en|Book` for a subject of the app without topics, whose books have no more than a title.
  const short =
    own && !topics && books.every((b) => !b.kind && bare(b.title) && !b.title.includes('|'));
  const first = short ? [key, ...books.map((x) => x.title)].join('|') : JSON.stringify(head);
  return [`#${first}`, ...inRuns(goalRows(goals, books)).map(goalLine)];
}

export const toLines = (pack: Pack): string =>
  [JSON.stringify(trim([pack.title, pack.grade])), ...pack.subjects.flatMap(subjectLines)].join(
    '\n',
  );

const number = (digits: string | undefined) => (digits ? Number(digits) : undefined);

function goalFrom(line: string): unknown {
  // With `s`: a title may hold U+2028 or U+2029, which `.` alone does not match.
  const routine = /^\*(\d?),(\d?),(.*)$/s.exec(line);
  if (routine) {
    const [, perWeek, repeat, title] = routine;
    const type = TYPES.indexOf('routine');
    return [type, title, null, number(perWeek), number(repeat), null, null, AS_TITLED];
  }
  const [, code, week, title] = /^(\d+),(-?\d*),(.*)$/s.exec(line) ?? [];
  return code ? [Number(code), title, number(week)] : JSON.parse(line);
}

/** The lines as the lists they stand for. */
function rowsOf(text: string): unknown[] {
  const [first = '', ...lines] = text.split('\n');
  const [title, grade] = list(JSON.parse(first));
  const subjects: unknown[][] = [];
  for (const line of lines) {
    if (!line.startsWith('#')) subjects.at(-1)!.push(goalFrom(line));
    else if (line[1] === '[') {
      const [key, name, books, topics] = list(JSON.parse(line.slice(1)));
      subjects.push([key, name, books, topics]);
    } else {
      const [key, ...titles] = line.slice(1).split('|');
      const books = titles.length ? titles.map((x) => [x]) : undefined;
      subjects.push([key, SAME, books, undefined]);
    }
  }
  return [title, grade, ...subjects];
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

/** The goal rows one by one again, with their titles in words. */
function spelled(rows: unknown[]): unknown[][] {
  const count = new Map<string, number>();
  return rows.flatMap((row): unknown[][] => {
    const [code, rest, week, ...more] = list(row);
    const type = TYPES[(code as number) % TYPES.length]!;
    const form = Math.floor((code as number) / TYPES.length) - 1;
    const word = words[type]?.[Math.floor(form / 2)];
    const title = () => {
      if (form < 0) return rest;
      let start = word!;
      if (form % 2 === 0) {
        count.set(type, (count.get(type) ?? 0) + 1);
        start += ` ${count.get(type)}`;
      }
      return rest && !Array.isArray(rest) ? `${start}: ${rest as string}` : start;
    };
    const [size = 0, gap] = (Array.isArray(rest) ? rest : [1]) as number[];
    if (form >= 0 && !word) throw new Error('word');
    // Steps would be built again for every goal of a run, which a made-up link can use up memory with.
    if (Array.isArray(rest) && list(row).length !== 3) throw new Error('run');
    return Array.from({ length: Math.min(size, RUN) }, (_, i) => [
      type,
      title(),
      i ? gap : week,
      ...more,
    ]);
  });
}

function sectionsFrom(row: unknown, goal: string, books: readonly Book[]) {
  const minutes = minutesIn(goal);
  const rows = row === AS_TITLED ? [[SAME, [SAME, [[SAME, null, minutes]]]]] : list(row);
  return rows.map((section) => {
    const [name, ...steps] = list(section);
    return {
      title: back(name, goal),
      steps: steps.map((step) => stepFrom(step, goal, books)),
    };
  });
}

/** What comes out is unchecked. Throws if the lines are of no pack at all. */
export function fromLines(text: string): unknown {
  const [title, grade, ...subjects] = rowsOf(text);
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
        goals: spelled(goals).map(
          ([type, goalTitle, week, perWeek, repeat, typeLabel, source, sections]) => {
            if (typeof week === 'number') before += week;
            return given({
              type,
              title: goalTitle,
              week: typeof week === 'number' ? before : undefined,
              perWeek,
              repeat: typeof repeat === 'number' ? REPEATS[repeat] : undefined,
              typeLabel,
              source,
              sections:
                sections === undefined || sections === null
                  ? undefined
                  : sectionsFrom(sections, goalTitle as string, books),
            });
          },
        ),
      });
    }),
  });
}
