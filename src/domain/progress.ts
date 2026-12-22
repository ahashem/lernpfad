import type { Day, Goal, ID, Level, ProfileData, Rating, Section, Step, Task } from './types.ts';

const stepKey = (goalId: ID, stepId: ID) => `${goalId}/${stepId}`;
const taskKey = (goalId: ID, stepId: ID, taskId: ID) => `${goalId}/${stepId}/${taskId}`;

export interface StepRating { first: Rating; latest: Rating; best: Level }

export interface Progress {
  tickDays: Map<string, Set<Day>>;
  ratings: Map<string, StepRating>;
}

export function buildProgress(d: Pick<ProfileData, 'ticks' | 'ratings'>): Progress {
  const tickDays = new Map<string, Set<Day>>();
  for (const t of d.ticks) {
    const k = taskKey(t.goalId, t.stepId, t.taskId);
    const set = tickDays.get(k);
    if (set) set.add(t.day); else tickDays.set(k, new Set([t.day]));
  }
  const ratings = new Map<string, StepRating>();
  for (const r of d.ratings) {
    const k = stepKey(r.goalId, r.stepId);
    const e = ratings.get(k);
    if (!e) { ratings.set(k, { first: r, latest: r, best: r.level }); continue; }
    if (r.at < e.first.at) e.first = r;
    if (r.at >= e.latest.at) e.latest = r;
    if (r.level > e.best) e.best = r.level;
  }
  return { tickDays, ratings };
}

export const activeTasks = (s: Step): Task[] => s.tasks.filter((t) => !t.archived);
export const activeSteps = (s: Section): Step[] => s.steps.filter((x) => !x.archived);
export const activeSections = (g: Goal): Section[] => g.sections.filter((s) => activeSteps(s).length > 0);

export interface FlatStep { section: Section; sectionIndex: number; step: Step; index: number; firstInSection: boolean }
export function flatSteps(g: Goal): FlatStep[] {
  const out: FlatStep[] = [];
  activeSections(g).forEach((section, sectionIndex) =>
    activeSteps(section).forEach((step, i) =>
      out.push({ section, sectionIndex, step, index: out.length, firstInSection: i === 0 })));
  return out;
}

/** Daily routines start fresh each day; everything else is ticked once. */
export function isTicked(p: Progress, g: Goal, stepId: ID, taskId: ID, day: Day): boolean {
  const days = p.tickDays.get(taskKey(g.id, stepId, taskId));
  return !!days && (g.daily ? days.has(day) : days.size > 0);
}

export interface Count { done: number; total: number }
export function countStep(p: Progress, g: Goal, s: Step, day: Day): Count {
  const tasks = activeTasks(s);
  return { done: tasks.filter((t) => isTicked(p, g, s.id, t.id, day)).length, total: tasks.length };
}
const sum = (cs: Count[]): Count => cs.reduce((a, c) => ({ done: a.done + c.done, total: a.total + c.total }), { done: 0, total: 0 });
export const countSection = (p: Progress, g: Goal, s: Section, day: Day): Count =>
  sum(activeSteps(s).map((x) => countStep(p, g, x, day)));
export const countGoal = (p: Progress, g: Goal, day: Day): Count =>
  sum(g.sections.map((s) => countSection(p, g, s, day)));

export const complete = (c: Count): boolean => c.total > 0 && c.done === c.total;

export const ratingOf = (p: Progress, goalId: ID, stepId: ID): StepRating | undefined => p.ratings.get(stepKey(goalId, stepId));
export const levelOf = (p: Progress, goalId: ID, stepId: ID): Level | null => ratingOf(p, goalId, stepId)?.latest.level ?? null;

/** Steps the child currently rates 3 or 4. */
export function safeSteps(p: Progress, g: Goal): Count {
  const steps = flatSteps(g);
  return { done: steps.filter((s) => (levelOf(p, g.id, s.step.id) ?? 0) >= 3).length, total: steps.length };
}

/** A goal is over when it was closed, or when its test day has passed. */
export const isOver = (g: Goal, today: Day): boolean =>
  g.doneAt !== undefined || (g.type !== 'routine' && g.date !== null && g.date < today);

export const isTest = (g: Goal): boolean => g.type !== 'routine';
