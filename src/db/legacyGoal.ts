import { isDay } from '../domain/dates.ts';
import type { Goal, ID, Section, Step, StepKind, Task } from '../domain/types.ts';
import { t } from '../i18n/index.ts';
import { legacyTaskId, TYPE, type LegacyGoal, type LegacyStep } from './legacyFile.ts';
import { newId } from './newId.ts';

/** Where the ticks of an old step go: its new step, and the new ID of each old task. */
export interface Target {
  step: Step;
  tasks: Map<string, ID>;
}
export interface Converted {
  goal: Goal;
  targets: Map<string, Target>;
}
const STEP_KIND: Record<string, StepKind> = { probe: 'mock', after: 'review', review: 'review' };

function toTask(oldText: string): Task {
  const m = /^([^:]{2,60}):\s*(\S.*)$/.exec(oldText);
  return m ? { id: newId(), book: m[1]!.trim(), text: m[2]! } : { id: newId(), text: oldText };
}

function oldTexts(s: LegacyStep): NonNullable<LegacyStep['tasks']> {
  if (s.tasks?.length) return s.tasks;
  if (s.ph) return [s.t];
  return [s.hint, s.more].filter((x): x is string => !!x);
}

function convertStep(s: LegacyStep, id: ID): Target {
  const known = new Map<string, ID>();
  const tasks = oldTexts(s).map((x) => {
    const old = typeof x === 'string' ? { id: legacyTaskId(x), t: x } : x;
    const task = toTask(old.t);
    if (!known.has(old.id)) known.set(old.id, task.id);
    return task;
  });
  const step: Step = {
    id,
    title: s.t,
    kind: STEP_KIND[s.kind ?? ''] ?? 'learn',
    ...(s.ex ? { example: s.ex } : {}),
    ...(s.ph && s.hint ? { hint: s.hint } : {}),
    ...(s.hid ? { hidden: true } : {}),
    tasks,
  };
  return { step, tasks: known };
}

type Place = Pick<Goal, 'id' | 'profileId' | 'subjectId'>;
export const emptyGoal = (place: Place, now: number): Goal => ({
  ...place,
  type: 'test',
  title: t.importOld.oldGoal,
  target: '',
  date: null,
  locked: false,
  provisional: false,
  placeholder: false,
  repeat: 'once',
  source: '',
  sections: [],
  createdAt: now,
  updatedAt: now,
});

export function convertGoal(g: LegacyGoal, place: Place, now: number): Converted {
  const targets = new Map<string, Target>();
  const sections = g.ms.map((m): Section => ({
    id: m.id,
    title: m.t ?? '',
    ...(isDay(m.day) ? { day: m.day } : {}),
    steps: m.steps.map((s) => {
      const target = convertStep(s, targets.has(s.id) ? newId() : s.id);
      if (!targets.has(s.id)) targets.set(s.id, target);
      return target.step;
    }),
  }));
  const goal: Goal = {
    ...emptyGoal(place, now),
    type: TYPE[g.type] ?? 'test',
    title: g.title ?? '',
    target: g.goal ?? '',
    date: isDay(g.date) ? g.date : null,
    ...(g.fenster ? { windowText: g.fenster } : {}),
    locked: g.lock,
    provisional: g.prov,
    placeholder: g.ph,
    repeat: g.daily ? 'daily' : 'once',
    ...(isDay(g.start) ? { startsOn: g.start } : {}),
    source: g.src ?? '',
    sections,
    ...(g.done ? { doneAt: now } : {}),
  };
  return { goal, targets };
}
