import { diffDays } from './dates.ts';
import { activeTasks, buildProgress, flatSteps, isOver, isTest, isTicked, levelOf, type Progress } from './progress.ts';
import type { Day, Goal, PlanItem, ProfileData, Task } from './types.ts';
import { isGoalLocked, stepAccess } from './unlock.ts';

const UNRATED = 2.5;

export interface Candidate extends PlanItem { test: boolean; sort: number[] }

const dayRank = (day: Day | undefined, today: Day): number =>
  day === undefined ? 2 : day === today ? 0 : day < today ? 1 : 3;

const compare = (a: Candidate, b: Candidate): number => {
  for (let i = 0; i < a.sort.length; i++) {
    const x = a.sort[i]!, y = b.sort[i]!;
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
};

type PlanData = Pick<ProfileData, 'goals' | 'opened' | 'ticks' | 'ratings'>;

/** Best first. One candidate per open, unfinished step: its first unticked task. */
export function candidates(d: PlanData, today: Day, progress: Progress = buildProgress(d)): Candidate[] {
  const out: Candidate[] = [];
  for (const g of d.goals) {
    if (g.daily || isOver(g, today) || isGoalLocked(g, today)) continue;
    const access = stepAccess(g, progress, d.opened, today);
    for (const { section, step } of flatSteps(g)) {
      if (access.get(step.id) !== 'open') continue;
      const task = activeTasks(step).find((t) => !isTicked(progress, g, step.id, t.id, today));
      if (!task) continue;
      out.push({
        goalId: g.id, stepId: step.id, taskId: task.id, test: isTest(g),
        sort: [
          dayRank(section.day, today),
          section.day ? diffDays(today, section.day) : Infinity,
          g.date ? diffDays(today, g.date) : Infinity,
          levelOf(progress, g.id, step.id) ?? UNRATED,
        ],
      });
    }
  }
  return out.sort(compare); // stable, so equal ones keep the order of the path
}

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
    if (n >= (c.test ? 2 : 1)) continue;
    perGoal.set(c.goalId, n + 1);
    picked.push(c);
  }
  for (const c of all) {
    if (picked.length >= tasksPerDay) break;
    if (!picked.includes(c)) picked.push(c);
  }
  return picked.map(strip);
}

/** Replaces one item with the best candidate that was not shown yet. Null if there is none. */
export function swapItem(d: PlanData, today: Day, items: PlanItem[], index: number, shown: readonly PlanItem[]): PlanItem[] | null {
  const all = candidates(d, today);
  const fresh = (seen: readonly PlanItem[]) => all.find((c) => !seen.some((s) => sameItem(s, c)));
  const next = fresh([...items, ...shown]) ?? fresh(items);
  if (!next) return null;
  return items.map((it, i) => (i === index ? strip(next) : it));
}

export interface ResolvedItem { item: PlanItem; goal: Goal; stepTitle: string; task: Task; done: boolean }
/** Drops items whose goal, step or task was removed in the meantime. */
export function resolvePlan(d: PlanData, items: readonly PlanItem[], today: Day, progress: Progress): ResolvedItem[] {
  const out: ResolvedItem[] = [];
  for (const item of items) {
    const goal = d.goals.find((g) => g.id === item.goalId);
    if (!goal) continue;
    const step = flatSteps(goal).find((f) => f.step.id === item.stepId)?.step;
    const task = step && activeTasks(step).find((t) => t.id === item.taskId);
    if (!step || !task) continue;
    const done = isTicked(progress, goal, step.id, task.id, today);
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
