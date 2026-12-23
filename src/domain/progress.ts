import { addDays, diffDays, mondayOf } from './dates.ts';
import type {
  Day,
  Goal,
  ID,
  Level,
  ProfileData,
  Rating,
  Repeat,
  Section,
  Step,
  Task,
} from './types.ts';

const stepKey = (goalId: ID, stepId: ID) => `${goalId}/${stepId}`;
export const taskKey = (goalId: ID, stepId: ID, taskId: ID) => `${goalId}/${stepId}/${taskId}`;

export interface StepRating {
  first: Rating;
  latest: Rating;
  best: Level;
}

export interface Progress {
  tickDays: Map<string, Set<Day>>;
  ratings: Map<string, StepRating>;
}

export function buildProgress(d: Pick<ProfileData, 'ticks' | 'ratings'>): Progress {
  const tickDays = new Map<string, Set<Day>>();
  for (const t of d.ticks) {
    const k = taskKey(t.goalId, t.stepId, t.taskId);
    const set = tickDays.get(k);
    if (set) set.add(t.day);
    else tickDays.set(k, new Set([t.day]));
  }
  const ratings = new Map<string, StepRating>();
  for (const r of d.ratings) {
    const k = stepKey(r.goalId, r.stepId);
    const e = ratings.get(k);
    if (!e) {
      ratings.set(k, { first: r, latest: r, best: r.level });
      continue;
    }
    if (r.at < e.first.at) e.first = r;
    if (r.at >= e.latest.at) e.latest = r;
    if (r.level > e.best) e.best = r.level;
  }
  return { tickDays, ratings };
}

export const activeTasks = (s: Step): Task[] => s.tasks.filter((t) => !t.archived);
export const activeSteps = (s: Section): Step[] => s.steps.filter((x) => !x.archived);
export const activeSections = (g: Goal): Section[] =>
  g.sections.filter((s) => activeSteps(s).length > 0);

export interface FlatStep {
  section: Section;
  sectionIndex: number;
  step: Step;
  index: number;
  firstInSection: boolean;
}
export function flatSteps(g: Goal): FlatStep[] {
  const out: FlatStep[] = [];
  activeSections(g).forEach((section, sectionIndex) =>
    activeSteps(section).forEach((step, i) =>
      out.push({ section, sectionIndex, step, index: out.length, firstInSection: i === 0 }),
    ),
  );
  return out;
}

/** Hides records that were taken back. Everything on screen is derived from the live ones. */
export const liveOnly = (d: ProfileData): ProfileData => ({
  ...d,
  ticks: d.ticks.filter((t) => !t.undoneAt),
  ratings: d.ratings.filter((r) => !r.undoneAt),
});

/** Whether a tick of `tickDay` still counts on `day`, given how often the goal repeats. */
export const samePeriod = (repeat: Repeat, tickDay: Day, day: Day): boolean =>
  repeat === 'once' || (repeat === 'daily' ? tickDay === day : mondayOf(tickDay) === mondayOf(day));

export function isTicked(p: Progress, g: Goal, key: string, day: Day): boolean {
  const days = p.tickDays.get(key);
  return !!days && [...days].some((d) => samePeriod(g.repeat, d, day));
}

export interface Count {
  done: number;
  total: number;
}
export function countStep(p: Progress, g: Goal, s: Step, day: Day): Count {
  const tasks = activeTasks(s);
  return {
    done: tasks.filter((t) => isTicked(p, g, taskKey(g.id, s.id, t.id), day)).length,
    total: tasks.length,
  };
}
const sum = (cs: Count[]): Count =>
  cs.reduce((a, c) => ({ done: a.done + c.done, total: a.total + c.total }), { done: 0, total: 0 });
export const countSection = (p: Progress, g: Goal, s: Section, day: Day): Count =>
  sum(activeSteps(s).map((x) => countStep(p, g, x, day)));
export const countGoal = (p: Progress, g: Goal, day: Day): Count =>
  sum(g.sections.map((s) => countSection(p, g, s, day)));

export const complete = (c: Count): boolean => c.total > 0 && c.done === c.total;

export const ratingOf = (p: Progress, goalId: ID, stepId: ID): StepRating | undefined =>
  p.ratings.get(stepKey(goalId, stepId));
export const levelOf = (p: Progress, goalId: ID, stepId: ID): Level | null =>
  ratingOf(p, goalId, stepId)?.latest.level ?? null;

/** Steps the child currently rates 3 or 4. */
export function safeSteps(p: Progress, g: Goal): Count {
  const steps = flatSteps(g);
  return {
    done: steps.filter((s) => (levelOf(p, g.id, s.step.id) ?? 0) >= 3).length,
    total: steps.length,
  };
}

export const isTest = (g: Goal): boolean =>
  g.type === 'exam' || g.type === 'vocab' || g.type === 'test';

/** The day of a test, or the last day of the week it is expected in. */
export const dueDay = (g: Goal): Day | null =>
  g.date ?? (g.expectedWeek === undefined ? null : addDays(g.expectedWeek, 6));

/** The tests of a subject that wait for their date. The one expected nearest to the day comes first. */
export function restingTests(goals: readonly Goal[], subjectId: ID, day: Day): Goal[] {
  const away = (g: Goal) =>
    g.expectedWeek === undefined
      ? Number.MAX_SAFE_INTEGER
      : Math.abs(diffDays(g.expectedWeek, mondayOf(day)));
  return goals
    .filter((g) => g.subjectId === subjectId && isTest(g) && !g.date)
    .filter((g) => !g.shelvedIn && g.doneAt === undefined)
    .sort((a, b) => away(a) - away(b));
}

/** Holidays and teachers move tests. One without a date stays in view this long after its week. */
const MOVED_DAYS = 14;
const lastDay = (g: Goal): Day | null =>
  g.date ?? (g.expectedWeek === undefined ? null : addDays(g.expectedWeek, 6 + MOVED_DAYS));

/** A goal is over when it was put away with its school year or closed, or when the day of its test has passed. Homework and projects stay open until they are done. */
export const isOver = (g: Goal, today: Day): boolean =>
  g.shelvedIn !== undefined ||
  g.doneAt !== undefined ||
  (isTest(g) && (lastDay(g) ?? today) < today);

/** Homework is ticked in the list of today. Everything else is a way with steps. */
export const hasPath = (g: Goal): boolean => g.type !== 'homework';

/** Smaller comes first: a test or project still ahead, one without a day or past it, a routine, what is over. */
function pathRank(g: Goal, today: Day): [number, string] {
  if (isOver(g, today)) return [3, ''];
  if (!isTest(g) && g.type !== 'project') return [2, ''];
  const due = dueDay(g);
  return due !== null && due >= today ? [0, due] : [1, ''];
}

/** The path shown when the child has not picked one. */
export function nextPathGoal(goals: readonly Goal[], today: Day): Goal | null {
  const sorted = goals.filter(hasPath).sort((a, b) => {
    const [x, dayA] = pathRank(a, today),
      [y, dayB] = pathRank(b, today);
    return x - y || dayA.localeCompare(dayB);
  });
  return sorted[0] ?? null;
}

/** Goals the child is asked to work on: those of an earlier school year or a subject that was put away rest, but their records still count. */
export function activeGoals(d: Pick<ProfileData, 'goals' | 'subjects'>): Goal[] {
  const archived = new Set(d.subjects.filter((s) => s.archived).map((s) => s.id));
  return d.goals.filter((g) => !g.shelvedIn && !archived.has(g.subjectId ?? ''));
}

/** Those, and everything of earlier school years, which can still be opened. */
export function openableGoals(d: Pick<ProfileData, 'goals' | 'subjects'>): Goal[] {
  const active = new Set(activeGoals(d));
  return d.goals.filter((g) => g.shelvedIn !== undefined || active.has(g));
}

/** Faces make sense where a child learns something, not for homework or a daily routine. */
export const hasFaces = (g: Goal): boolean => g.repeat !== 'daily' && g.type !== 'homework';
