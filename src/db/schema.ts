import * as z from 'zod/mini';
import { isDay } from '../domain/dates.ts';
import {
  INTRO,
  SCHOOL_TYPES,
  SWATCHES,
  WEEK_GOALS,
  type Goal,
  type ProfileData,
} from '../domain/types.ts';
import { currentEmoji } from '../domain/newProfile.ts';

// Zod would otherwise try to compile code at runtime, which the page's security policy forbids.
z.config({ jitless: true });

/** Imported files are untrusted: everything is checked and capped here, unknown fields are dropped. */
export const LIMITS = {
  pathBytes: 1_000_000,
  backupBytes: 20_000_000,
  profiles: 50,
  pasteChars: 100_000,
  sections: 40,
  steps: 200,
  tasks: 1000,
  archivedSteps: 2000,
  archivedTasks: 10_000,
  text: 500,
} as const;

const text = z.string().check(z.maxLength(LIMITS.text));
const id = z.string().check(z.minLength(1), z.maxLength(100));
const day = z.string().check(z.refine(isDay), z.meta({ format: 'date' }));
const time = z.number().check(z.nonnegative());
export const range = (min: number, max: number) => z.int().check(z.minimum(min), z.maximum(max));
const minutes = range(1, 600);
const schoolYear = z.string().check(z.regex(/^\d{4}-\d{2}$/));
const three = z.union([z.literal(1), z.literal(2), z.literal(3)]);
const kind = z.enum(['learn', 'mock', 'review']);
export const goalType = z.enum(['exam', 'vocab', 'test', 'homework', 'project', 'routine']);
const repeat = z.enum(['once', 'daily', 'weekly']);

const task = z.object({
  id,
  text,
  book: z.optional(text),
  minutes: z.optional(minutes),
  archived: z.optional(z.boolean()),
});
const step = z.object({
  id,
  title: text,
  kind,
  example: z.optional(text),
  hint: z.optional(text),
  hidden: z.optional(z.boolean()),
  archived: z.optional(z.boolean()),
  tasks: z.array(task).check(z.maxLength(LIMITS.tasks + LIMITS.archivedTasks)),
});
const section = z.object({
  id,
  title: text,
  day: z.optional(day),
  steps: z.array(step).check(z.maxLength(LIMITS.steps + LIMITS.archivedSteps)),
});

type Archivable = { archived?: boolean | undefined };
type Sized = { steps: (Archivable & { tasks: (Archivable & { text: string })[] })[] }[];
/** Archived entries only carry progress. They have their own cap and take no room from the checklist. */
export const withinLimits = (sections: Sized): boolean => {
  const steps = sections.flatMap((s) => s.steps),
    tasks = steps.flatMap((s) => s.tasks.map((k) => s.archived || k.archived));
  const active = steps.filter((s) => !s.archived).length,
    activeTasks = tasks.filter((archived) => !archived).length;
  return (
    sections.filter((s) => !s.steps.length || s.steps.some((x) => !x.archived)).length <=
      LIMITS.sections &&
    active <= LIMITS.steps &&
    steps.length - active <= LIMITS.archivedSteps &&
    activeTasks <= LIMITS.tasks &&
    tasks.length - activeTasks <= LIMITS.archivedTasks
  );
};
const unique = (ids: string[]) => new Set(ids).size === ids.length;

const yearSettings = z.object({
  grade: range(1, 13),
  stage: z.enum(['S1', 'S2', 'S3', 'S4', 'S5']),
  scaleId: z.string().check(z.maxLength(20)),
  motto: z.string().check(z.maxLength(60)),
  skin: z.enum(['wald', 'heft']),
  weekGoal: z.literal(WEEK_GOALS),
  tasksPerDay: three,
  editGate: z.enum(['hold', 'none']),
});
const schoolType = z.enum(SCHOOL_TYPES);
const subjectIds = z.array(id).check(z.maxLength(200));
export const profileSchema = z.extend(yearSettings, {
  id,
  nickname: z.string().check(z.minLength(1), z.maxLength(40)),
  emoji: z.string().check(z.minLength(1), z.maxLength(16), z.overwrite(currentEmoji)),
  region: z.nullable(z.string().check(z.maxLength(10))),
  schoolType: z.optional(schoolType),
  overrides: z.optional(
    z.object({
      bodyPx: z.optional(z.union([z.literal(16), z.literal(18), z.literal(20)])),
      header: z.optional(z.enum(['art', 'compact'])),
      taskMinutes: z.optional(minutes),
      mockMinutes: z.optional(minutes),
      readAloud: z.optional(z.boolean()),
      celebration: z.optional(z.enum(['full', 'reduced', 'toast'])),
      examWord: z.optional(z.string().check(z.maxLength(40))),
      wideText: z.optional(z.boolean()),
      calm: z.optional(z.boolean()),
    }),
  ),
  tasksByWeekday: z.optional(z.array(z.union([z.literal(0), three])).check(z.length(7))),
  intro: z.optional(z.array(z.enum(INTRO)).check(z.maxLength(INTRO.length))),
  lastBackupAt: z.optional(time),
  year: z.optional(
    z.object({
      schoolYear,
      before: z.optional(
        z.object({
          schoolYear,
          profile: z.partial(yearSettings),
          schoolType: z.optional(z.nullable(schoolType)),
          archived: subjectIds,
          revived: subjectIds,
          added: subjectIds,
        }),
      ),
    }),
  ),
  createdAt: time,
  updatedAt: time,
});
const subjectSchema = z.object({
  id,
  profileId: id,
  key: z.string().check(z.maxLength(40)),
  name: z.string().check(z.minLength(1), z.maxLength(60)),
  short: z.string().check(z.maxLength(20)),
  color: z.enum(SWATCHES),
  icon: z.string().check(z.maxLength(40)),
  core: z.boolean(),
  order: z.number(),
  archived: z.boolean(),
  books: z.array(z.object({ title: text, kind: text })).check(z.maxLength(50)),
});
export const goalSchema = z
  .object({
    id,
    profileId: id,
    subjectId: z.optional(id),
    type: goalType,
    typeLabel: z.optional(text),
    title: text,
    target: text,
    // Older versions saved a mistyped year. Such a goal comes back without a date, so the rest of the backup is not lost.
    date: z.catch(z.nullable(day), null),
    windowText: z.optional(text),
    expectedWeek: z.optional(day),
    locked: z.boolean(),
    provisional: z.boolean(),
    placeholder: z.boolean(),
    repeat,
    startsOn: z.optional(day),
    weekdays: z.optional(z.array(range(0, 6)).check(z.minLength(1), z.maxLength(7))),
    source: text,
    sections: z.array(section).check(z.refine(withinLimits)),
    shelvedIn: z.optional(schoolYear),
    resultNote: z.optional(text),
    doneAt: z.optional(time),
    offerDismissed: z.optional(z.boolean()),
    createdAt: time,
    updatedAt: time,
  })
  .check(
    z.refine(
      (g) =>
        unique(g.sections.map((s) => s.id)) &&
        unique(g.sections.flatMap((s) => s.steps.map((x) => x.id))),
    ),
  );

const ref = { id, profileId: id, goalId: id };
export const profileDataSchema = z
  .object({
    profile: profileSchema,
    subjects: z.array(subjectSchema).check(z.maxLength(200)),
    goals: z.array(goalSchema).check(z.maxLength(5000)),
    ticks: z.array(
      z.object({ ...ref, stepId: id, taskId: id, day, at: time, undoneAt: z.optional(time) }),
    ),
    ratings: z.array(
      z.object({
        ...ref,
        stepId: id,
        level: z.union([three, z.literal(4)]),
        proof: z.boolean(),
        at: time,
        undoneAt: z.optional(time),
      }),
    ),
    opened: z.array(z.object({ ...ref, sectionId: id })),
    results: z.array(z.object({ ...ref, sectionId: id, outcome: three, at: time })),
    learnDays: z.array(z.object({ profileId: id, day })),
    freeDays: z
      .array(
        z.object({ id, profileId: id, from: day, to: day }).check(z.refine((r) => r.from <= r.to)),
      )
      .check(z.maxLength(500)),
    earned: z.array(
      z.object({ profileId: id, badgeId: z.string().check(z.maxLength(60)), at: time }),
    ),
    plans: z.array(
      z.object({
        profileId: id,
        day,
        items: z.array(z.object({ goalId: id, stepId: id, taskId: id })),
      }),
    ),
  })
  .check(
    z.refine((d) => {
      const pid = d.profile.id,
        goals = new Set(d.goals.map((g) => g.id)),
        subjects = new Set(d.subjects.map((s) => s.id));
      const own = [
        d.subjects,
        d.goals,
        d.ticks,
        d.ratings,
        d.opened,
        d.results,
        d.learnDays,
        d.freeDays,
        d.earned,
        d.plans,
      ].every((l) => l.every((r) => r.profileId === pid));
      return (
        own &&
        d.goals.every((g) => g.subjectId === undefined || subjects.has(g.subjectId)) &&
        [d.ticks, d.ratings, d.opened, d.results].every((l) => l.every((r) => goals.has(r.goalId)))
      );
    }),
  ) satisfies z.ZodMiniType<unknown>;

const pathTask = z.object({ text, book: z.optional(text), minutes: z.optional(minutes) });
export const pathStep = z.object({
  title: text.check(z.minLength(1)),
  kind: z._default(kind, 'learn'),
  example: z.optional(text),
  hint: z.optional(text),
  hidden: z.optional(z.boolean()),
  tasks: z._default(z.array(pathTask).check(z.maxLength(LIMITS.tasks)), []),
});
export const pathGoalSchema = z.object({
  subjectKey: z.string().check(z.maxLength(40)),
  subjectName: z.optional(z.string().check(z.maxLength(60))),
  type: goalType,
  repeat: z.optional(repeat),
  typeLabel: z.optional(text),
  title: text.check(z.minLength(1)),
  grade: z.optional(range(1, 13)),
  source: z._default(text, ''),
  sections: z
    .array(
      z.object({
        title: text,
        steps: z.array(pathStep).check(z.maxLength(LIMITS.steps)),
      }),
    )
    .check(z.maxLength(LIMITS.sections), z.refine(withinLimits)),
});
export type PathGoal = z.infer<typeof pathGoalSchema>;

/* ---------- reading files ---------- */

export type FileErrorCode = 'json' | 'size' | 'format' | 'newer' | 'limits' | 'broken';
export class FileError extends Error {
  constructor(readonly code: FileErrorCode) {
    super(code);
  }
}

export async function readJson(file: Blob, maxBytes: number): Promise<unknown> {
  if (file.size > maxBytes) throw new FileError('size');
  try {
    return JSON.parse(await file.text());
  } catch {
    throw new FileError('json');
  }
}
/** Checks the envelope, so a file from a newer version gets a clear message. */
export function envelope(raw: unknown, format: string, version: number): Record<string, unknown> {
  const o = raw as Record<string, unknown> | null;
  if (typeof o !== 'object' || o === null || o.format !== format || typeof o.version !== 'number')
    throw new FileError('format');
  if (o.version > version) throw new FileError('newer');
  return o;
}
export function parse<T>(schema: z.ZodMiniType<T>, raw: unknown): T {
  const r = schema.safeParse(raw);
  if (r.success) return r.data;
  throw new FileError(r.error.issues.every((i) => i.code === 'too_big') ? 'limits' : 'broken');
}
// The schema and the types must describe the same data; this fails to compile if they drift apart.
export const checkData = (raw: unknown): ProfileData => parse<ProfileData>(profileDataSchema, raw);
type Same =
  z.infer<typeof goalSchema> extends Goal
    ? Goal extends z.infer<typeof goalSchema>
      ? true
      : false
    : false;
/** @public Checked by the compiler only. */
export const goalSchemaMatches: Same = true;
