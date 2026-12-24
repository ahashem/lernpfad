import { isOver } from './progress.ts';
import { schoolTypeOf } from './schoolType.ts';
import type {
  Book,
  Day,
  Goal,
  GoalType,
  ID,
  OfficialPack,
  Profile,
  Section,
  Step,
  Subject,
  Suggestions,
} from './types.ts';

/** Suggested topics by subject key, from the official packs that fit this child. */
export function suggestionsFor(
  packs: readonly OfficialPack[],
  child: Pick<Profile, 'grade' | 'region' | 'schoolType'>,
): ReadonlyMap<string, Suggestions> {
  const fits = ({ regions, schoolType, pack }: OfficialPack) =>
    pack.grade === child.grade &&
    schoolType === schoolTypeOf(child) &&
    regions.some((x) => x === child.region);
  return new Map(
    packs
      .filter(fits)
      .flatMap(({ pack }) => pack.subjects)
      .flatMap(({ key, topics }) => (key && topics ? [[key, topics] as const] : [])),
  );
}

export interface TickList {
  ordered: boolean;
  /** The textbooks to choose from. Empty where one list fits every book. */
  textbooks: string[];
  /** Missing until the textbook of this subject is known. */
  chosen?: Suggestions['books'][number];
}

/** The topics to tick for a test. */
export function tickList(
  suggestions: ReadonlyMap<string, Suggestions>,
  { key, books }: Pick<Subject, 'key' | 'books'>,
  type: GoalType,
): TickList | undefined {
  const pack = type === 'exam' ? suggestions.get(key) : undefined;
  if (!pack) return;
  return {
    ordered: pack.ordered,
    textbooks: pack.books.flatMap((x) => x.textbook ?? []),
    chosen: pack.books.find(
      (x) => x.textbook === null || books.some((y) => y.title === x.textbook),
    ),
  };
}

/** A test ahead that still has only the general steps, with topics there to tick. */
export const offersTopics = (
  suggestions: ReadonlyMap<string, Suggestions>,
  goal: Goal,
  subject: Pick<Subject, 'key' | 'books'>,
  today: Day,
): boolean =>
  goal.placeholder && !isOver(goal, today) && !!tickList(suggestions, subject, goal.type);

/** The subject's books with this textbook in place of any other one that could be chosen. */
export const withTextbook = (
  books: readonly Book[],
  textbooks: readonly string[],
  title: string,
): Book[] => [...books.filter((x) => !textbooks.includes(x.title)), { title, kind: '' }];

const titled = (topic: string) => (step: Step) => step.title.trim() === topic;

/** A topic is ticked while a step of that name counts. Nothing else is stored about it. */
export const isTicked = (sections: readonly Section[], topic: string): boolean =>
  sections.some((x) => x.steps.some((y) => !y.archived && titled(topic)(y)));

/**
 * Ticks or unticks a topic. A step that was there before comes back with its ID, and so with its
 * progress: `saved` holds the sections as they were last saved.
 */
export function toggleTopic(
  sections: readonly Section[],
  topic: string,
  {
    topics,
    saved,
    heading,
    newId,
  }: { topics: string[]; saved: readonly Section[]; heading: string; newId: () => ID },
): Section[] {
  const named = titled(topic);
  if (isTicked(sections, topic))
    return sections
      .map((x) => ({ ...x, steps: x.steps.filter((y) => y.archived || !named(y)) }))
      .filter((x) => x.steps.length > 0);
  if (sections.some((x) => x.steps.some(named)))
    return sections.map((x) => ({
      ...x,
      steps: x.steps.map((y) => (named(y) ? { ...y, archived: false } : y)),
    }));
  const step: Step = saved.flatMap((x) => x.steps).find(named) ?? {
    id: newId(),
    title: topic,
    kind: 'learn',
    tasks: [],
  };
  const place = (y: Step) => topics.indexOf(y.title.trim());
  const home = sections.find((x) => x.steps.some((y) => place(y) >= 0)) ??
    sections.find((x) => x.title === heading) ?? { id: newId(), title: heading, steps: [] };
  // Before the first topic that comes later in the list, so the steps keep the list's order.
  const later = home.steps.findIndex((y) => place(y) > topics.indexOf(topic));
  const at = later < 0 ? home.steps.length : later;
  const steps = [...home.steps.slice(0, at), { ...step, archived: false }, ...home.steps.slice(at)];
  return sections.includes(home)
    ? sections.map((x) => (x === home ? { ...x, steps } : x))
    : [...sections, { ...home, steps }];
}
