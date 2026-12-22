import { addDays, diffDays, inRange, weekday } from './dates.ts';
import {
  activeGoals,
  activeTasks,
  buildProgress,
  flatSteps,
  isOver,
  isTicked,
  levelOf,
  taskKey,
  type Progress,
} from './progress.ts';
import type { Day, FreeDay, Goal, PlanItem, Profile, ProfileData, Task } from './types.ts';
import { isGoalLocked, stepAccess } from './unlock.ts';

const UNRATED = 2.5;

export interface Candidate extends PlanItem {
  /** How many tasks of this goal the first pass may take. */
  cap: number;
  sort: number[];
}
/** Where tasks for today come from. More sources can be added without touching the plan. */
type Source = (d: PlanData, today: Day, p: Progress) => Candidate[];

const dayRank = (day: Day | undefined, today: Day): number =>
  day === undefined ? 2 : day === today ? 0 : day < today ? 1 : 3;

const compare = (a: Candidate, b: Candidate): number => {
  for (let i = 0; i < a.sort.length; i++) {
    const x = a.sort[i]!,
      y = b.sort[i]!;
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
};

type PlanData = Pick<ProfileData, 'subjects' | 'goals' | 'opened' | 'ticks' | 'ratings'>;

/** Homework comes first when it is due by tomorrow. Before that it waits under its subject. */
const isUrgent = (g: Goal, today: Day) =>
  g.type === 'homework' && g.date !== null && g.date <= addDays(today, 1);
const isWaiting = (g: Goal, today: Day) =>
  g.type === 'homework' && g.date !== null && !isUrgent(g, today);

/** One candidate per open, unfinished step: its first unticked task. */
const fromGoals: Source = (d, today, progress) => {
  const out: Candidate[] = [];
  for (const g of d.goals) {
    if (g.repeat === 'daily' || isWaiting(g, today) || isOver(g, today) || isGoalLocked(g, today))
      continue;
    const access = stepAccess(g, progress, d.opened, today);
    for (const { section, step } of flatSteps(g)) {
      if (access.get(step.id) !== 'open') continue;
      const task = activeTasks(step).find(
        (t) => !isTicked(progress, g, taskKey(g.id, step.id, t.id), today),
      );
      if (!task) continue;
      out.push({
        goalId: g.id,
        stepId: step.id,
        taskId: task.id,
        cap: g.type === 'routine' ? 1 : 2,
        sort: [
          isUrgent(g, today) ? 0 : 1,
          dayRank(section.day, today),
          section.day ? diffDays(today, section.day) : Infinity,
          g.date ? diffDays(today, g.date) : Infinity,
          levelOf(progress, g.id, step.id) ?? UNRATED,
        ],
      });
    }
  }
  return out;
};
const SOURCES: readonly Source[] = [fromGoals];

/** Best first. The sort is stable, so equal ones keep the order of the path. */
export const candidates = (
  d: PlanData,
  today: Day,
  progress: Progress = buildProgress(d),
): Candidate[] => {
  const active = { ...d, goals: activeGoals(d) };
  return SOURCES.flatMap((source) => source(active, today, progress)).sort(compare);
};

/** Tasks for this day: none on a day off, else the weekday's own number. */
export const loadOf = (d: { profile: Profile; freeDays: readonly FreeDay[] }, day: Day): number =>
  d.freeDays.some((f) => inRange(day, f))
    ? 0
    : (d.profile.tasksByWeekday?.[weekday(day)] ?? d.profile.tasksPerDay);

const strip = ({ goalId, stepId, taskId }: PlanItem): PlanItem => ({ goalId, stepId, taskId });
export const sameItem = (a: PlanItem, b: PlanItem): boolean =>
  a.goalId === b.goalId && a.stepId === b.stepId && a.taskId === b.taskId;

export function buildPlan(d: PlanData, today: Day, tasksPerDay: number): PlanItem[] {
  const all = candidates(d, today);
  const picked: Candidate[] = [];
  const perGoal = new Map<string, number>();
  for (const c of all) {
    if (picked.length >= tasksPerDay) break;
    const n = perGoal.get(c.goalId) ?? 0;
    if (n >= c.cap) continue;
    perGoal.set(c.goalId, n + 1);
    picked.push(c);
  }
  for (const c of all) {
    if (picked.length >= tasksPerDay) break;
    if (!picked.includes(c)) picked.push(c);
  }
  return picked.map(strip);
}

export interface Swap {
  items: readonly PlanItem[];
  item: PlanItem;
  shown: readonly PlanItem[];
}
/** Replaces one item with the best candidate that was not shown yet. Null if there is none. */
export function swapItem(d: PlanData, today: Day, { items, item, shown }: Swap): PlanItem[] | null {
  const all = candidates(d, today);
  const fresh = (seen: readonly PlanItem[]) => all.find((c) => !seen.some((s) => sameItem(s, c)));
  const next = fresh([...items, ...shown]) ?? fresh(items);
  if (!next) return null;
  return items.map((it) => (sameItem(it, item) ? strip(next) : it));
}

export interface ResolvedItem {
  item: PlanItem;
  goal: Goal;
  stepTitle: string;
  task: Task;
  done: boolean;
}
/** Drops items whose goal, step or task was removed or put away in the meantime. */
export function resolvePlan(
  d: PlanData,
  items: readonly PlanItem[],
  today: Day,
  progress: Progress,
): ResolvedItem[] {
  const out: ResolvedItem[] = [],
    goals = activeGoals(d);
  for (const item of items) {
    const goal = goals.find((g) => g.id === item.goalId);
    if (!goal) continue;
    const step = flatSteps(goal).find((f) => f.step.id === item.stepId)?.step;
    const task = step && activeTasks(step).find((t) => t.id === item.taskId);
    if (!step || !task) continue;
    const done = isTicked(progress, goal, taskKey(goal.id, step.id, task.id), today);
    if (!done && isOver(goal, today)) continue;
    out.push({ item, goal, stepTitle: step.title, task, done });
  }
  return out;
}

export function taskMinutes(task: Task, fallback: number): number {
  if (task.minutes) return task.minutes;
  const m = /\((\d{1,3}) Min\.\)/.exec(task.text); // i18n-ok: format that parents type
  return m ? Number(m[1]) : fallback;
}
