import { badgesNow } from '../domain/badges.ts';
import { isDay } from '../domain/dates.ts';
import { buildProgress } from '../domain/progress.ts';
import type {
  Ctx,
  Day,
  Earned,
  Goal,
  ID,
  Level,
  Opened,
  Profile,
  ProfileData,
  Rating,
  Result,
  Section,
  Step,
  StepKind,
  Subject,
  Task,
  Tick,
} from '../domain/types.ts';
import { xpOf } from '../domain/xp.ts';
import { t } from '../i18n/index.ts';
import { write } from './index.ts';
import {
  BADGE,
  legacyTaskId,
  SUBJECT_KEYS,
  TYPE,
  type LegacyFile,
  type LegacyGoal,
  type LegacyProgress,
  type LegacyStep,
} from './legacyFile.ts';
import { newId } from './newId.ts';
import { loadProfile } from './store.ts';
import { makeSubject } from './subjects.ts';

/** Where the ticks of an old step go: its new step, and the new ID of each old task. */
interface Target {
  step: Step;
  tasks: Map<string, ID>;
}
interface Converted {
  goal: Goal;
  targets: Map<string, Target>;
}
interface Records {
  ticks: Tick[];
  ratings: Rating[];
  orphans: number;
}
const STEP_KIND: Record<string, StepKind> = { probe: 'mock', after: 'review', review: 'review' };

// Fixed goal IDs, so the same file cannot be added twice.
const goalId = (profileId: ID, old: string): ID => `old-${profileId}-${old}`;

const noon = (day: Day) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y!, m! - 1, d, 12).getTime();
};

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
const emptyGoal = (place: Place, now: number): Goal => ({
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

function convertGoal(g: LegacyGoal, place: Place, now: number): Converted {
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

/** Progress of a step that no longer exists goes to an archived step. */
function archivedStep({ goal, targets }: Converted, id: ID): Target {
  const step: Step = {
    id,
    title: t.importOld.oldStep,
    kind: 'learn',
    archived: true,
    tasks: [],
  };
  const target = { step, tasks: new Map<string, ID>() };
  if (!goal.sections.length) goal.sections.push({ id: newId(), title: '', steps: [] });
  goal.sections[goal.sections.length - 1]!.steps.push(step);
  targets.set(id, target);
  return target;
}

/** Old ticks are stored as "task" or, for daily tasks, as "task@day". */
function readTick(key: string, value: unknown, today: Day): { oldTask: string; day: Day } {
  const cut = key.lastIndexOf('@');
  const dayInKey = cut > 0 ? key.slice(cut + 1) : value;
  return {
    oldTask: cut > 0 ? key.slice(0, cut) : key,
    day: [dayInKey, value].find(isDay) ?? today,
  };
}

function addTicks(out: Records, goal: Goal, target: Target, ticks: ReturnType<typeof readTick>[]) {
  for (const { oldTask, day } of ticks) {
    let taskId = target.tasks.get(oldTask);
    if (!taskId) {
      out.orphans++;
      const task: Task = { id: newId(), text: t.importOld.oldTask, archived: true };
      target.step.tasks.push(task);
      taskId = task.id;
      // A daily task was ticked on several days, but is still one task.
      if (goal.repeat === 'daily') target.tasks.set(oldTask, taskId);
    }
    out.ticks.push({
      id: newId(),
      profileId: goal.profileId,
      goalId: goal.id,
      stepId: target.step.id,
      taskId,
      day,
      at: noon(day),
    });
  }
}

function addRatings(out: Records, goal: Goal, stepId: ID, p: LegacyProgress) {
  if (!p.lvl) return;
  const at = p.at ?? goal.createdAt,
    base = { profileId: goal.profileId, goalId: goal.id, stepId };
  if (p.first && p.first !== p.lvl)
    out.ratings.push({
      ...base,
      id: newId(),
      level: p.first as Level,
      proof: false,
      at: Math.max(0, at - 1),
    });
  out.ratings.push({ ...base, id: newId(), level: p.lvl as Level, proof: !!p.proof, at });
}

const hasProgress = (p: LegacyProgress) => !!p.lvl || Object.keys(p.done ?? {}).length > 0;

function addProgress(
  out: Records,
  to: Converted,
  prog: Record<string, LegacyProgress>,
  today: Day,
) {
  for (const [stepId, p] of Object.entries(prog)) {
    if (!hasProgress(p)) continue;
    const target = to.targets.get(stepId) ?? archivedStep(to, stepId);
    const ticks = Object.entries(p.done ?? {}).map(([k, value]) => readTick(k, value, today));
    addTicks(out, to.goal, target, ticks);
    addRatings(out, to.goal, target.step.id, p);
  }
}

function convertResults(f: LegacyFile, profileId: ID, now: number): Result[] {
  return Object.keys(f.goals).flatMap((oldId) =>
    Object.entries(f.res[oldId]?.ms ?? {}).flatMap(([sectionId, outcome]) =>
      outcome === 1 || outcome === 2 || outcome === 3
        ? [
            {
              id: newId(),
              profileId,
              goalId: goalId(profileId, oldId),
              sectionId,
              outcome,
              at: f.res[oldId]?.at ?? now,
            },
          ]
        : [],
    ),
  );
}

const convertOpened = (f: LegacyFile, profileId: ID): Opened[] =>
  Object.entries(f.meta.open ?? {})
    .filter(([oldId]) => f.goals[oldId])
    .flatMap(([oldId, list]) =>
      [...new Set(list)].map((sectionId) => ({
        id: newId(),
        profileId,
        goalId: goalId(profileId, oldId),
        sectionId,
      })),
    );

function convertProfile({ wg, skin }: LegacyFile['meta'], profile: Profile, now: number): Profile {
  return {
    ...profile,
    ...(wg === 3 || wg === 4 || wg === 5 || wg === 6 ? { weekGoal: wg } : {}),
    ...(skin === 'wald' || skin === 'heft' ? { skin } : {}),
    updatedAt: now,
  };
}

/** Finds the subject of an old goal, or adds it to the list. */
function subjectFor(oldKey: string, profileId: ID, subjects: Subject[]): ID {
  const wanted = SUBJECT_KEYS.find((x) => x === oldKey);
  const have = subjects.find((s) => s.key === oldKey) ?? (wanted ? undefined : subjects[0]);
  if (have) return have.id;
  const s = makeSubject(profileId, wanted ?? 'de', subjects, true);
  subjects.push(s);
  return s.id;
}

export interface LegacyResult {
  data: ProfileData;
  orphans: number;
  xp: number;
}

/** Adds the old records to a profile. Pure: the caller stores the result. */
export function convertLegacy(f: LegacyFile, d: ProfileData, ctx: Ctx): LegacyResult {
  const pid = d.profile.id,
    now = ctx.now,
    subjects = [...d.subjects],
    goals: Goal[] = [],
    out: Records = { ticks: [], ratings: [], orphans: 0 };

  for (const [oldId, g] of Object.entries(f.goals)) {
    const place = {
      id: goalId(pid, oldId),
      profileId: pid,
      subjectId: subjectFor(g.sub, pid, subjects),
    };
    const converted = convertGoal(g, place, now);
    goals.push(converted.goal);
    addProgress(out, converted, f.prog[oldId] ?? {}, ctx.today);
  }
  // Progress of goals that were deleted on the old page
  for (const [oldId, prog] of Object.entries(f.prog)) {
    if (f.goals[oldId] || !Object.values(prog).some(hasProgress)) continue;
    const place = {
      id: goalId(pid, oldId),
      profileId: pid,
      subjectId: subjects[0]?.id ?? subjectFor('de', pid, subjects),
    };
    const goal = { ...emptyGoal(place, now), doneAt: now };
    goals.push(goal);
    addProgress(out, { goal, targets: new Map() }, prog, ctx.today);
  }

  const days = new Set([...d.learnDays.map((l) => l.day), ...(f.meta.days ?? []).filter(isDay)]);
  const data: ProfileData = {
    ...d,
    subjects,
    goals: [...d.goals, ...goals],
    ticks: [...d.ticks, ...out.ticks],
    ratings: [...d.ratings, ...out.ratings],
    results: [...d.results, ...convertResults(f, pid, now)],
    opened: [...d.opened, ...convertOpened(f, pid)],
    learnDays: [...days].sort().map((day) => ({ profileId: pid, day })),
    profile: convertProfile(f.meta, d.profile, now),
  };
  const have = new Set(d.earned.map((e) => e.badgeId));
  const badges = new Set<string>([
    ...(f.meta.badges ?? []).flatMap((b) => (typeof b === 'string' && BADGE[b] ? [BADGE[b]] : [])),
    ...badgesNow(data, buildProgress(data), ctx),
  ]);
  const earned: Earned[] = [...badges]
    .filter((b) => !have.has(b))
    .map((badgeId) => ({ profileId: pid, badgeId, at: now }));
  data.earned = [...d.earned, ...earned];
  return { data, orphans: out.orphans, xp: xpOf(out) };
}

/** One transaction. Throws if this file was imported before. */
export const importLegacy = (f: LegacyFile, profileId: ID, ctx: Ctx): Promise<void> =>
  write(async (tx) => {
    const d = await loadProfile(tx, profileId);
    if (!d) return;
    const { data } = convertLegacy(f, d, ctx);
    const fresh = <T>(all: T[], old: T[]) => all.slice(old.length);
    await tx.add('goals', fresh(data.goals, d.goals));
    await tx.add('subjects', fresh(data.subjects, d.subjects));
    for (const name of ['ticks', 'ratings', 'results', 'opened', 'earned'] as const)
      await tx.add(name, fresh(data[name] as unknown[], d[name] as unknown[]) as never);
    for (const l of data.learnDays) await tx.put('learnDays', l);
    await tx.put('profiles', data.profile);
  });
