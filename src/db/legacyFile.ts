import { z } from 'zod';
import type { BadgeId } from '../config/badges.ts';
import type { SubjectKey } from '../config/subjects.ts';
import type { GoalType } from '../domain/types.ts';
import { FileError, LIMITS, parse, readJson, withinLimits } from './schema.ts';

/* The old page used a hash of the wording as the ID of a task. */
const hash = (s: string) => {
  let h = 5381;
  for (const ch of s) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0;
  return h.toString(36);
};
export const legacyTaskId = (text: string) => 'k' + hash(text);

const text = z.string().max(LIMITS.text);
const opt = text.nullish();
const flag = z.unknown().optional().transform(Boolean);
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
  proof: z.unknown().optional(),
});
const oldFile = z.object({
  goals: z.record(z.string().max(200), oldGoal),
  prog: z.record(z.string().max(200), z.record(z.string().max(200), oldProg)).default({}),
  meta: z
    .object({
      days: z.array(z.unknown()).max(5000).nullish(),
      badges: z.array(z.unknown()).max(500).nullish(),
      open: z.record(z.string(), z.array(z.string())).nullish(),
      wg: z.unknown().optional(),
      skin: z.unknown().optional(),
    })
    .default({}),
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
export type LegacyGoal = z.infer<typeof oldGoal>;
export type LegacyStep = z.infer<typeof oldStep>;
export type LegacyProgress = z.infer<typeof oldProg>;

export const TYPE: Record<string, GoalType> = {
  ka: 'exam',
  vt: 'vocab',
  test: 'test',
  rt: 'routine',
};
export const SUBJECT_KEYS: readonly SubjectKey[] = ['de', 'ma', 'en', 'la', 'gewi', 'nawi'];
export const BADGE: Record<string, BadgeId> = {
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
