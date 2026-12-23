import { addDays, diffDays, mondayOf } from '../domain/dates.ts';
import { isTest } from '../domain/progress.ts';
import type { Day, Goal, Profile, Subject } from '../domain/types.ts';
import { PACK_FORMAT, PACK_VERSION, type Pack, type PackGoal } from './packSchema.ts';
import { sharedSections } from './pathfile.ts';

/** The Monday of the week a goal was or is expected in. A routine starts in it. */
function weekOf(g: Goal): Day | undefined {
  const day = g.type === 'routine' ? g.startsOn : (g.date ?? g.expectedWeek);
  return day && mondayOf(day);
}

/** Week 1 as it is proposed: three weeks before the first test, so that it opens right away. */
export function firstWeek(goals: readonly Goal[]): Day | null {
  const [first] = goals.flatMap((g) => (isTest(g) ? (weekOf(g) ?? []) : [])).sort();
  return first ? addDays(first, -21) : null;
}

/** The goals as a pack lists them: by subject, with those without one at the end. Never homework. */
export const bySubject = (
  subjects: readonly Subject[],
  goals: readonly Goal[],
): { subject: Subject | undefined; goals: Goal[] }[] =>
  [...subjects, undefined]
    .map((subject) => ({
      subject,
      goals: goals.filter((g) => g.subjectId === subject?.id && g.type !== 'homework'),
    }))
    .filter((group) => group.goals.length > 0);

/** What a pack of several holds beyond a single goal. */
interface Several {
  title: string;
  /** Any day of week 1, or null for a pack without weeks. */
  start: Day | null;
  /** Whether tests take their learning steps along. Routines always do: they are their steps. */
  steps: boolean;
}

/** Whether a goal is sent with its own steps. Without, the reader gets the app's general ones. */
export const carriesSteps = (g: Goal, steps: boolean): boolean =>
  !g.placeholder && (steps || g.type === 'routine');

const opt = <K extends string, V>(key: K, value: V | undefined | '' | false) =>
  value ? ({ [key]: value } as Record<K, V>) : {};

/** Weeks and the number of days a week, never a date or a weekday. */
function timing(g: Goal, start: Day | null) {
  const monday = start && weekOf(g);
  const week = monday ? diffDays(mondayOf(start), monday) / 7 + 1 : 0;
  return {
    // A routine that runs from the first week needs none.
    ...opt('week', week > (g.type === 'routine' ? 1 : 0) && week <= 60 && week),
    ...opt('perWeek', g.weekdays && g.weekdays.length < 7 && g.weekdays.length),
  };
}

/** Field by field, so nothing about the child can slip in. */
const packGoal = (g: Goal, several?: Several): PackGoal => ({
  type: g.type as PackGoal['type'],
  ...opt('typeLabel', g.typeLabel),
  title: g.title,
  ...(several ? timing(g, several.start) : {}),
  ...(g.repeat === 'once' ? {} : { repeat: g.repeat }),
  ...opt('source', g.source),
  ...(carriesSteps(g, several?.steps ?? true) ? { sections: sharedSections(g) } : {}),
});

/** Without `several`, the pack is one goal under its own title. */
export function makePack(
  { profile, subjects }: { profile: Pick<Profile, 'grade'>; subjects: readonly Subject[] },
  goals: readonly Goal[],
  several?: Several,
): Pack {
  return {
    format: PACK_FORMAT,
    version: PACK_VERSION,
    title: several?.title ?? goals[0]!.title,
    grade: profile.grade,
    subjects: bySubject(subjects, goals).map(({ subject, goals: own }) => ({
      ...(subject && !subject.key.startsWith('x-') ? { key: subject.key } : {}),
      ...(subject ? { name: subject.name } : {}),
      ...(subject?.books.length ? { books: subject.books } : {}),
      goals: own.map((g) => packGoal(g, several)),
    })),
  };
}
