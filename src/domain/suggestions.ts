import { packsOn } from '../config/flags.ts';
import { PACKS } from '../i18n/de/packs.ts';
import type { GoalType, ID, Profile, Section, Step, Suggestions } from './types.ts';

/** Suggested topics for one subject, or nothing where no pack fits this child. */
export function suggestionsFor(
  { grade, region }: Pick<Profile, 'grade' | 'region'>,
  subject: string,
): Suggestions | undefined {
  // The packs are made from plans of Gymnasium Klasse 5 in these two states only.
  if (!packsOn() || grade !== 5 || (region !== 'DE-BE' && region !== 'DE-BB')) return;
  return PACKS.get(subject);
}

/** The topics to tick for a test. Packs that differ by textbook need the textbook choice first. */
export function tickList(
  profile: Pick<Profile, 'grade' | 'region'>,
  subject: string,
  type: GoalType,
): { topics: string[]; ordered: boolean } | undefined {
  const pack = type === 'exam' ? suggestionsFor(profile, subject) : undefined;
  const [book] = pack?.books ?? [];
  if (pack && book?.textbook === null) return { topics: book.topics, ordered: pack.ordered };
}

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
