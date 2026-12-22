import { z } from 'zod';
import type { BadgeId } from '../config/badges.ts';
import type { SubjectKey } from '../config/subjects.ts';
import { badgesNow } from '../domain/badges.ts';
import { isDay } from '../domain/dates.ts';
import { buildProgress } from '../domain/progress.ts';
import type {
  Ctx,
  Day,
  Earned,
  Goal,
  GoalType,
  ID,
  Level,
  Outcome,
  ProfileData,
  Rating,
  Result,
  Section,
  Step,
  Task,
  Tick,
} from '../domain/types.ts';
import { xpOf } from '../domain/xp.ts';
import { t } from '../i18n/index.ts';
import { makeSubject, newId } from './actions.ts';
import { write } from './index.ts';
import { FileError, LIMITS, parse, readJson, withinLimits } from './schema.ts';
import { loadProfile } from './store.ts';

/* The old page used a hash of the wording as the ID of a task. */
const hash = (s: string) => {
  let h = 5381;
  for (const ch of s) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0;
  return h.toString(36);
};
export const legacyTaskId = (text: string) => 'k' + hash(text);

const text = z.string().max(LIMITS.text);
const opt = text.nullish();
const flag = z.unknown().transform(Boolean);
const key = z.string().min(1).max(200);
const oldStep = z.object({
  id: key,
  t: text,
  kind: opt,
  ex: opt,
  hint: opt,
  more: opt,
  hid: flag,
  ph: flag,
  tasks: z
    .array(z.union([text, z.object({ id: key, t: text })]))
    .max(LIMITS.tasks)
    .nullish(),
});
const oldGoal = z.object({
  sub: z.string().max(40),
  type: z.string().max(20),
  title: opt,
  goal: opt,
  date: opt,
  src: opt,
  fenster: opt,
  start: opt,
  prov: flag,
  lock: flag,
  ph: flag,
  daily: flag,
  done: flag,
  ms: z
    .array(z.object({ id: key, t: opt, day: opt, steps: z.array(oldStep).max(LIMITS.steps) }))
    .max(LIMITS.sections)
    .refine(withinTasks),
});
function withinTasks(ms: { steps: { tasks?: unknown[] | null | undefined }[] }[]) {
  return withinLimits(ms.map((m) => ({ steps: m.steps.map((s) => ({ tasks: s.tasks ?? [] })) })));
}
const level = z.number().int().min(0).max(4).nullish();
const oldProg = z.object({
  done: z.record(z.string().max(200), z.unknown()).nullish(),
  lvl: level,
  first: level,
  at: z.number().finite().nonnegative().nullish(),
  proof: z.unknown(),
});
const oldFile = z.object({
  goals: z.record(z.string().max(200), oldGoal),
  prog: z.record(z.string().max(200), z.record(z.string().max(200), oldProg)).default({}),
  meta: z
    .object({
      days: z.array(z.unknown()).max(5000).nullish(),
      badges: z.array(z.unknown()).max(500).nullish(),
      open: z.record(z.string(), z.array(z.string())).nullish(),
      wg: z.unknown(),
      skin: z.unknown(),
    })
    .default({ wg: null, skin: null }),
  res: z
    .record(
      z.string().max(200),
      z.object({
        ms: z.record(z.string(), z.unknown()).nullish(),
        at: z.number().finite().nonnegative().nullish(),
      }),
    )
    .default({}),
});
export type LegacyFile = z.infer<typeof oldFile>;

const TYPE: Record<string, GoalType> = { ka: 'exam', vt: 'vocab', test: 'test', rt: 'routine' };
const SUBJECT_KEYS: readonly SubjectKey[] = ['de', 'ma', 'en', 'la', 'gewi', 'nawi'];
const BADGE: Record<string, BadgeId> = {
  first: 'first-rating',
  honest: 'all-rated',
  climb: 'improved',
  leap: 'leap',
  camp: 'section-safe',
  summit: 'goal-super',
  week: 'week-goal',
  early: 'early-start',
  mini10: 'ticks-10',
  mini50: 'ticks-50',
  mini100: 'ticks-100',
  probe1: 'mock-1',
  probe2: 'mock-2',
  calib: 'calibrated',
  all3: 'three-subjects',
  rt3: 'routine-3',
  rt30: 'routine-30',
  rt7: 'routine-run-7',
};

export async function readLegacy(file: Blob): Promise<LegacyFile> {
  const raw = await readJson(file, LIMITS.backupBytes);
  if (typeof raw !== 'object' || raw === null || !('goals' in raw)) throw new FileError('format');
  return parse(oldFile as unknown as z.ZodType<LegacyFile>, raw);
}

/** XP as the old page counted it, used to prove that nothing is lost. */
export function legacyXp(f: LegacyFile): number {
  return Object.values(f.prog)
    .flatMap((g) => Object.values(g))
    .reduce((a, p) => a + Object.keys(p.done ?? {}).length * 5 + (p.lvl ? 5 : 0), 0);
}

const noon = (day: Day) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y!, m! - 1, d!, 12).getTime();
};

function toTask(oldText: string): Task {
  const m = /^([^:]{2,60}):\s*(\S.*)$/.exec(oldText);
  return m ? { id: newId(), book: m[1]!.trim(), text: m[2]! } : { id: newId(), text: oldText };
}

export interface LegacyResult {
  data: ProfileData;
  orphans: number;
  xp: number;
}

/** Adds the old records to a profile. Pure: the caller stores the result. */
export function convertLegacy(f: LegacyFile, d: ProfileData, ctx: Ctx): LegacyResult {
  const pid = d.profile.id,
    now = ctx.now;
  const subjects = [...d.subjects];
  const subjectId = (k: string): ID => {
    const wanted = SUBJECT_KEYS.find((x) => x === k);
    const have = subjects.find((s) => s.key === k) ?? (wanted ? undefined : subjects[0]);
    if (have) return have.id;
    const s = makeSubject(pid, wanted ?? 'de', subjects.length, subjects, true);
    subjects.push(s);
    return s.id;
  };
  // Fixed goal IDs, so the same file cannot be added twice.
  const goalId = (old: string) => `old-${pid}-${old}`;
  const goals: Goal[] = [],
    ticks: Tick[] = [],
    ratings: Rating[] = [],
    results: Result[] = [];
  let orphans = 0;

  for (const [oldId, g] of Object.entries(f.goals)) {
    const lookup = new Map<string, { step: Step; tasks: Map<string, ID> }>();
    const sections = g.ms.map((m): Section => ({
      id: m.id,
      title: m.t ?? '',
      ...(isDay(m.day) ? { day: m.day } : {}),
      steps: m.steps.map((s): Step => {
        const texts = s.tasks?.length
          ? s.tasks
          : s.ph
            ? [s.t]
            : [s.hint, s.more].filter((x): x is string => !!x);
        const known = new Map<string, ID>();
        const tasks = texts.map((x) => {
          const old = typeof x === 'string' ? { id: legacyTaskId(x), t: x } : x;
          const task = toTask(old.t);
          if (!known.has(old.id)) known.set(old.id, task.id);
          return task;
        });
        const step: Step = {
          id: lookup.has(s.id) ? newId() : s.id,
          title: s.t,
          kind:
            s.kind === 'probe'
              ? 'mock'
              : s.kind === 'after' || s.kind === 'review'
                ? 'review'
                : 'learn',
          ...(s.ex ? { example: s.ex } : {}),
          ...(s.ph && s.hint ? { hint: s.hint } : {}),
          ...(s.hid ? { hidden: true } : {}),
          tasks,
        };
        if (!lookup.has(s.id)) lookup.set(s.id, { step, tasks: known });
        return step;
      }),
    }));
    const type = TYPE[g.type] ?? 'test',
      created = now;
    const goal: Goal = {
      id: goalId(oldId),
      profileId: pid,
      subjectId: subjectId(g.sub),
      type,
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
      createdAt: created,
      updatedAt: created,
    };
    goals.push(goal);
    addProgress(goal, f.prog[oldId] ?? {}, lookup);
    for (const [sectionId, v] of Object.entries(f.res[oldId]?.ms ?? {}))
      if (v === 1 || v === 2 || v === 3)
        results.push({
          id: newId(),
          profileId: pid,
          goalId: goal.id,
          sectionId,
          outcome: v as Outcome,
          at: f.res[oldId]?.at ?? now,
        });
  }
  // Progress of goals that were deleted on the old page
  for (const [oldId, prog] of Object.entries(f.prog)) {
    if (
      f.goals[oldId] ||
      !Object.values(prog).some((p) => p.lvl || Object.keys(p.done ?? {}).length)
    )
      continue;
    const goal: Goal = {
      id: goalId(oldId),
      profileId: pid,
      subjectId: subjects[0]?.id ?? subjectId('de'),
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
      doneAt: now,
      createdAt: now,
      updatedAt: now,
    };
    goals.push(goal);
    addProgress(goal, prog, new Map());
  }

  function addProgress(
    goal: Goal,
    prog: LegacyFile['prog'][string],
    lookup: Map<string, { step: Step; tasks: Map<string, ID> }>,
  ) {
    for (const [stepId, p] of Object.entries(prog)) {
      const done = Object.entries(p.done ?? {});
      if (!done.length && !p.lvl) continue;
      let entry = lookup.get(stepId);
      if (!entry) {
        entry = {
          step: {
            id: stepId,
            title: t.importOld.oldStep,
            kind: 'learn',
            archived: true,
            tasks: [],
          },
          tasks: new Map(),
        };
        if (!goal.sections.length) goal.sections.push({ id: newId(), title: '', steps: [] });
        goal.sections[goal.sections.length - 1]!.steps.push(entry.step);
        lookup.set(stepId, entry);
      }
      for (const [k, value] of done) {
        const cut = k.lastIndexOf('@');
        const oldTask = cut > 0 ? k.slice(0, cut) : k,
          fromKey = cut > 0 ? k.slice(cut + 1) : value;
        const day: Day = isDay(fromKey) ? fromKey : isDay(value) ? value : ctx.today;
        let taskId = entry.tasks.get(oldTask);
        if (!taskId) {
          orphans++;
          const task: Task = { id: newId(), text: t.importOld.oldTask, archived: true };
          entry.step.tasks.push(task);
          taskId = task.id;
          if (goal.repeat === 'daily') entry.tasks.set(oldTask, taskId); // the same task on other days
        }
        ticks.push({
          id: newId(),
          profileId: pid,
          goalId: goal.id,
          stepId: entry.step.id,
          taskId,
          day,
          at: noon(day),
        });
      }
      if (p.lvl) {
        const at = p.at ?? now,
          base = { profileId: pid, goalId: goal.id, stepId: entry.step.id };
        if (p.first && p.first !== p.lvl)
          ratings.push({
            ...base,
            id: newId(),
            level: p.first as Level,
            proof: false,
            at: Math.max(0, at - 1),
          });
        ratings.push({ ...base, id: newId(), level: p.lvl as Level, proof: !!p.proof, at });
      }
    }
  }

  const days = new Set([...d.learnDays.map((l) => l.day), ...(f.meta.days ?? []).filter(isDay)]);
  const opened = Object.entries(f.meta.open ?? {}).flatMap(([g, list]) =>
    f.goals[g]
      ? [...new Set(list)].map((sectionId) => ({
          id: newId(),
          profileId: pid,
          goalId: goalId(g),
          sectionId,
        }))
      : [],
  );
  const wg = f.meta.wg,
    skin = f.meta.skin;
  const data: ProfileData = {
    ...d,
    subjects,
    goals: [...d.goals, ...goals],
    ticks: [...d.ticks, ...ticks],
    ratings: [...d.ratings, ...ratings],
    results: [...d.results, ...results],
    opened: [...d.opened, ...opened],
    learnDays: [...days].sort().map((day) => ({ profileId: pid, day })),
    profile: {
      ...d.profile,
      ...(wg === 3 || wg === 4 || wg === 5 || wg === 6 ? { weekGoal: wg } : {}),
      ...(skin === 'wald' || skin === 'heft' ? { skin } : {}),
      updatedAt: now,
    },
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
  return { data, orphans, xp: xpOf({ ticks, ratings }) };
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
