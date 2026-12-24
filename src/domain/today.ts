import { addDays, diffDays, inRange, weekday } from './dates.ts';
import {
  activeGoals,
  activeTasks,
  buildProgress,
  dueDay,
  flatSteps,
  isOver,
  isTicked,
  levelOf,
  taskKey,
  type Progress,
} from './progress.ts';
import type {
  Day,
  DayRange,
  FreeDay,
  Goal,
  PlanItem,
  Profile,
  ProfileData,
  Task,
} from './types.ts';
import { isGoalLocked, stepAccess } from './unlock.ts';

const UNRATED = 2.5;

export interface Candidate extends PlanItem {
  /** How many tasks of this goal the first pass may take. */
  cap: number;
  urgent: boolean;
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

type PlanData = Omit<ProfileData, 'plans'>;

/** Homework is urgent when no other day with tasks is left before it is due. Until then it waits under its subject. */
const isUrgent = (d: PlanData, g: Goal, today: Day): boolean => {
  if (g.type !== 'homework' || g.date === null) return false;
  for (let day = addDays(today, 1); day < g.date; day = addDays(day, 1))
    if (loadOf(d, day) > 0) return false;
  return true;
};

/** The open homework that is due next and that no plan has asked for yet. */
export const waitingHomework = (d: PlanData, today: Day): Goal | undefined =>
  activeGoals(d)
    .filter((g) => g.type === 'homework' && g.date !== null)
    .filter((g) => !isOver(g, today) && !isUrgent(d, g, today))
    .sort((a, b) => a.date!.localeCompare(b.date!))[0];

/** One candidate per open, unfinished step: its first unticked task. Urgent homework brings all of them. */
const fromGoals: Source = (d, today, progress) => {
  const out: Candidate[] = [];
  for (const g of d.goals) {
    if (g.repeat === 'daily' || isOver(g, today) || isGoalLocked(g, today)) continue;
    const urgent = isUrgent(d, g, today);
    if (g.type === 'homework' && g.date !== null && !urgent) continue;
    const access = stepAccess(g, progress, d.opened, today),
      due = dueDay(g);
    for (const { section, step } of flatSteps(g)) {
      if (access.get(step.id) !== 'open') continue;
      const left = activeTasks(step).filter(
        (t) => !isTicked(progress, g, taskKey(g.id, step.id, t.id), today),
      );
      const picked = (urgent ? left : left.slice(0, 1)).map((task) => ({
        goalId: g.id,
        stepId: step.id,
        taskId: task.id,
        urgent,
        cap: g.type === 'routine' ? 1 : 2,
        sort: [
          urgent ? 0 : 1,
          // A project past its date never takes the place of what is still ahead.
          due !== null && due < today ? 1 : 0,
          dayRank(section.day, today),
          section.day ? diffDays(today, section.day) : Infinity,
          due ? diffDays(today, due) : Infinity,
          levelOf(progress, g.id, step.id) ?? UNRATED,
        ],
      }));
      out.push(...picked);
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

/** The routines of this day. One with chosen weekdays also rests on days off and holidays. */
export const routinesOn = (
  d: Pick<ProfileData, 'goals' | 'subjects' | 'profile' | 'freeDays'>,
  holidays: readonly DayRange[],
  day: Day,
): Goal[] => {
  const rests = loadOf(d, day) === 0 || holidays.some((r) => inRange(day, r));
  return activeGoals(d).filter(
    (g) =>
      g.repeat === 'daily' &&
      !isOver(g, day) &&
      !isGoalLocked(g, day) &&
      (!g.weekdays || (!rests && g.weekdays.includes(weekday(day)))),
  );
};

/** The next of the coming six days that has something to do, as things stand today. Each has its own weekday name. */
export const nextTaskDay = (
  d: PlanData,
  holidays: readonly DayRange[],
  today: Day,
): Day | undefined =>
  [1, 2, 3, 4, 5, 6]
    .map((n) => addDays(today, n))
    .find(
      (day) =>
        routinesOn(d, holidays, day).length > 0 ||
        (loadOf(d, day) > 0 && candidates(d, day).length > 0),
    );

/** A plan entry is one small thing every week: a daily routine with one task on chosen weekdays. */
export const isPlanEntry = (g: Goal): boolean =>
  g.repeat === 'daily' &&
  g.weekdays !== undefined &&
  flatSteps(g).flatMap((f) => activeTasks(f.step)).length === 1;

/**
 * An entry made with the week plan, which may also be taken out there: every text in it is its title.
 * A routine from the goal editor has section and step titles of its own, so it stays.
 */
export const isOwnEntry = (g: Goal): boolean =>
  isPlanEntry(g) &&
  flatSteps(g).every(
    ({ section, step }) =>
      section.title === g.title &&
      step.title === g.title &&
      activeTasks(step).every((task) => task.text === g.title),
  );

/** The planned entries of each weekday, Monday first. Null on a day without tasks. */
export const planLoad = (
  d: Pick<ProfileData, 'goals' | 'subjects' | 'profile'>,
  today: Day,
): (number | null)[] => {
  const entries = activeGoals(d).filter((g) => isPlanEntry(g) && !isOver(g, today));
  return Array.from({ length: 7 }, (_, i) =>
    d.profile.tasksByWeekday?.[i] === 0
      ? null
      : entries.filter((g) => g.weekdays!.includes(i)).length,
  );
};

/** Why nothing more can be planned on a day with these entries. Null if something can. */
export const dayState = (entries: number | null, perDay: number): 'free' | 'full' | null => {
  if (entries === null) return 'free';
  return entries >= perDay ? 'full' : null;
};

/** For each weekday, Monday first, why nothing more can be planned on it. */
export const planDays = (
  d: Pick<ProfileData, 'goals' | 'subjects' | 'profile'>,
  today: Day,
  perDay: number,
) => planLoad(d, today).map((entries) => dayState(entries, perDay));

const strip = ({ goalId, stepId, taskId }: PlanItem): PlanItem => ({ goalId, stepId, taskId });
export const sameItem = (a: PlanItem, b: PlanItem): boolean =>
  a.goalId === b.goalId && a.stepId === b.stepId && a.taskId === b.taskId;

/** Every task of a goal, as a plan names it. */
export const tasksOf = (goal: Goal): PlanItem[] =>
  flatSteps(goal).flatMap(({ step }) =>
    activeTasks(step).map((task) => ({ goalId: goal.id, stepId: step.id, taskId: task.id })),
  );

/** Urgent homework is always part of the plan, even if that makes it longer than usual. */
export function buildPlan(d: PlanData, today: Day, tasksPerDay: number): PlanItem[] {
  const ranked = candidates(d, today),
    all = ranked.filter((c) => !c.urgent),
    picked = ranked.filter((c) => c.urgent);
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
