import { templateSections } from '../config/templates.ts';
import { keepProgress } from '../domain/checklist.ts';
import { toDay } from '../domain/dates.ts';
import { activeTasks, flatSteps } from '../domain/progress.ts';
import { hasRoutine } from '../domain/routine.ts';
import { isPlanEntry, planDays } from '../domain/today.ts';
import type { Day, Goal, GoalType, ID, Subject } from '../domain/types.ts';
import { t } from '../i18n/index.ts';
import { closeHomework } from './actions.ts';
import { write } from './index.ts';
import { loadProfile, type Tx } from './store.ts';
import { newId } from './newId.ts';
import { checkGoal } from './goalCheck.ts';

export function makeGoal(
  core: Pick<Goal, 'profileId' | 'subjectId' | 'type' | 'title' | 'date'>,
  routine: 'habit' | 'routine' = 'routine',
): Goal {
  const now = Date.now();
  return {
    ...core,
    id: newId(),
    target: '',
    locked: false,
    provisional: false,
    placeholder: true,
    repeat: core.type === 'routine' ? 'daily' : 'once',
    source: '',
    sections: templateSections(core.type, newId, routine),
    createdAt: now,
    updatedAt: now,
  };
}
export const defaultTitle = (type: GoalType, subject: string, examWord: string): string =>
  t.goalTitle[type](subject, examWord);

/** Homework in a few seconds: subject, text, day. */
export function makeHomework(profileId: ID, subject: Subject, text: string, date: Day): Goal {
  const goal = makeGoal({ profileId, subjectId: subject.id, type: 'homework', title: text, date }),
    step = goal.sections[0]!.steps[0]!;
  return {
    ...goal,
    placeholder: false,
    sections: [
      { ...goal.sections[0]!, steps: [{ ...step, title: text, tasks: [{ id: newId(), text }] }] },
    ],
  };
}

/** One small thing on chosen weekdays, in the child's or the app's words. */
export function makePlanEntry(
  profileId: ID,
  { title, subjectId, weekdays }: { title: string; subjectId: ID | undefined; weekdays: number[] },
): Goal {
  const goal = makeGoal({ profileId, type: 'routine', title, date: null }),
    step = { id: newId(), title, kind: 'learn' as const, tasks: [{ id: newId(), text: title }] };
  return {
    ...goal,
    ...(subjectId ? { subjectId } : {}),
    weekdays,
    placeholder: false,
    sections: [{ id: newId(), title, steps: [step] }],
  };
}

/** A daily routine without a subject, with one step for each thing to do. Without `days`, every day. */
export function makeRoutine(
  profileId: ID,
  title: string,
  things: readonly string[],
  days?: readonly number[],
): Goal {
  const goal = makeGoal({ profileId, type: 'routine', title, date: null }),
    steps = things.map((text) => ({
      id: newId(),
      title: text,
      kind: 'learn' as const,
      tasks: [{ id: newId(), text }],
    }));
  return {
    ...goal,
    ...(days && days.length < 7 ? { weekdays: [...days].sort((a, b) => a - b) } : {}),
    placeholder: false,
    sections: [{ id: newId(), title, steps }],
  };
}

/** The room in the week plan: from which day on, and how many entries a day holds. */
interface Room {
  today: Day;
  perDay: number;
}
const hasRoom = async (tx: Tx, goal: Goal, { today, perDay }: Room): Promise<boolean> => {
  const blocked = planDays((await loadProfile(tx, goal.profileId))!, today, perDay);
  return !goal.weekdays!.some((day) => blocked[day]);
};

/**
 * Saves the routine unless one of its name is running, for example after a double tap. False if it
 * takes a place in the week plan and there is none, for example through a second tab.
 */
export const addRoutineOnce = (goal: Goal, room?: Room): Promise<boolean> =>
  write(async (tx) => {
    if (hasRoutine(await tx.where('goals', 'profileId', goal.profileId), goal.title)) return true;
    if (room && isPlanEntry(goal) && !(await hasRoom(tx, goal, room))) return false;
    checkGoal(goal);
    await tx.add('goals', [goal]);
    return true;
  });

/** False if one of its days is already full or free, for example through a second tab. */
export const addPlanEntry = (goal: Goal, today: Day, perDay: number): Promise<boolean> =>
  write(async (tx) => {
    if (!(await hasRoom(tx, goal, { today, perDay }))) return false;
    checkGoal(goal);
    await tx.add('goals', [goal]);
    return true;
  });

/** What has to be ticked. While this stays the same, homework that was closed by hand stays closed. */
const todo = (g: Goal): string =>
  [g.type, ...flatSteps(g).flatMap((f) => activeTasks(f.step).map((x) => x.id))].sort().join();

/** Editing keeps every ID. Steps and tasks with progress that were removed stay behind as archived. */
export const saveGoal = (goal: Goal): Promise<void> =>
  write(async (tx) => {
    const old = await tx.get('goals', goal.id);
    const now = Date.now();
    if (!old) {
      checkGoal(goal);
      await tx.add('goals', [{ ...goal, createdAt: now, updatedAt: now }]);
      return;
    }
    const ticks = await tx.where('ticks', 'goalId', goal.id),
      ratings = await tx.where('ratings', 'goalId', goal.id);
    const used = {
      steps: new Set([...ticks, ...ratings].map((r) => r.stepId)),
      tasks: new Set(ticks.map((x) => x.taskId)),
    };
    const next = {
      ...goal,
      sections: keepProgress(old.sections, goal.sections, used),
      updatedAt: now,
    };
    checkGoal(next);
    await tx.put('goals', next);
    if (next.type === 'homework' && todo(next) !== todo(old))
      await closeHomework(tx, next, { today: toDay(new Date(now)), now });
  });

/** Opening a goal again also brings it back from the school year it was put away with. */
export const setGoalDone = (id: ID, done: boolean): Promise<void> =>
  write(async (tx) => {
    const g = await tx.get('goals', id);
    if (!g) return;
    const { doneAt: _old, shelvedIn: _year, ...rest } = g;
    await tx.put('goals', {
      ...rest,
      ...(done ? { doneAt: Date.now() } : {}),
      updatedAt: Date.now(),
    });
  });

export const dismissOffer = (id: ID): Promise<void> =>
  write(async (tx) => {
    const g = await tx.get('goals', id);
    if (g) await tx.put('goals', { ...g, offerDismissed: true, updatedAt: Date.now() });
  });

export const deleteGoal = (id: ID): Promise<void> =>
  write(async (tx) => {
    const g = await tx.get('goals', id);
    if (!g) return;
    await tx.del('goals', g);
    for (const name of ['ticks', 'ratings', 'opened', 'results'] as const)
      await tx.delWhere(name, 'goalId', id);
    for (const p of await tx.where('plans', 'profileId', g.profileId))
      if (p.items.some((i) => i.goalId === id))
        await tx.put('plans', { ...p, items: p.items.filter((i) => i.goalId !== id) });
  });
