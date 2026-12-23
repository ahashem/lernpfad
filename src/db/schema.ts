import { z } from 'zod';
import { isDay, isTypedDay } from '../domain/dates.ts';
import { SWATCHES, WEEK_GOALS, type Goal, type ProfileData } from '../domain/types.ts';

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

const text = z.string().max(LIMITS.text);
const id = z.string().min(1).max(100);
const day = z.string().refine(isDay).meta({ format: 'date' });
const time = z.number().finite().nonnegative();
const minutes = z.number().int().min(1).max(600);
const schoolYear = z.string().regex(/^\d{4}-\d{2}$/);
const three = z.union([z.literal(1), z.literal(2), z.literal(3)]);
const kind = z.enum(['learn', 'mock', 'review']);
export const goalType = z.enum(['exam', 'vocab', 'test', 'homework', 'project', 'routine']);
const repeat = z.enum(['once', 'daily', 'weekly']);

const task = z.object({
  id,
  text,
  book: text.optional(),
  minutes: minutes.optional(),
  archived: z.boolean().optional(),
});
const step = z.object({
  id,
  title: text,
  kind,
  example: text.optional(),
  hint: text.optional(),
  hidden: z.boolean().optional(),
  archived: z.boolean().optional(),
  tasks: z.array(task).max(LIMITS.tasks + LIMITS.archivedTasks),
});
const section = z.object({
  id,
  title: text,
  day: day.optional(),
  steps: z.array(step).max(LIMITS.steps + LIMITS.archivedSteps),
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
  grade: z.number().int().min(1).max(13),
  stage: z.enum(['S1', 'S2', 'S3', 'S4', 'S5']),
  scaleId: z.string().max(20),
  motto: z.string().max(60),
  skin: z.enum(['wald', 'heft']),
  weekGoal: z.literal(WEEK_GOALS),
  tasksPerDay: three,
  editGate: z.enum(['hold', 'none']),
});
const subjectIds = z.array(id).max(200);
export const profileSchema = yearSettings.extend({
  id,
  nickname: z.string().min(1).max(40),
  emoji: z.string().min(1).max(16),
  region: z.string().max(10).nullable(),
  overrides: z
    .object({
      bodyPx: z.union([z.literal(16), z.literal(18), z.literal(20)]).optional(),
      header: z.enum(['art', 'compact']).optional(),
      taskMinutes: minutes.optional(),
      mockMinutes: minutes.optional(),
      readAloud: z.boolean().optional(),
      celebration: z.enum(['full', 'reduced', 'toast']).optional(),
      examWord: z.string().max(40).optional(),
      wideText: z.boolean().optional(),
      calm: z.boolean().optional(),
    })
    .optional(),
  tasksByWeekday: z
    .array(z.union([z.literal(0), three]))
    .length(7)
    .optional(),
  lastBackupAt: time.optional(),
  year: z
    .object({
      schoolYear,
      before: z
        .object({
          schoolYear,
          profile: yearSettings.partial(),
          archived: subjectIds,
          revived: subjectIds,
          added: subjectIds,
        })
        .optional(),
    })
    .optional(),
  createdAt: time,
  updatedAt: time,
});
const subjectSchema = z.object({
  id,
  profileId: id,
  key: z.string().max(40),
  name: z.string().min(1).max(60),
  short: z.string().max(20),
  color: z.enum(SWATCHES),
  icon: z.string().max(40),
  core: z.boolean(),
  order: z.number().finite(),
  archived: z.boolean(),
  books: z.array(z.object({ title: text, kind: text })).max(50),
});
export const goalSchema = z
  .object({
    id,
    profileId: id,
    subjectId: id.optional(),
    type: goalType,
    typeLabel: text.optional(),
    title: text,
    target: text,
    // Older versions saved a mistyped year. Such a goal comes back without a date, so the rest of the backup is not lost.
    date: day.nullable().catch(null),
    windowText: text.optional(),
    locked: z.boolean(),
    provisional: z.boolean(),
    placeholder: z.boolean(),
    repeat,
    startsOn: day.optional(),
    weekdays: z.array(z.number().int().min(0).max(6)).min(1).max(7).optional(),
    source: text,
    sections: z.array(section).refine(withinLimits),
    shelvedIn: schoolYear.optional(),
    resultNote: text.optional(),
    doneAt: time.optional(),
    offerDismissed: z.boolean().optional(),
    createdAt: time,
    updatedAt: time,
  })
  .refine(
    (g) =>
      unique(g.sections.map((s) => s.id)) &&
      unique(g.sections.flatMap((s) => s.steps.map((x) => x.id))),
  );

export type GoalIssue = 'date' | 'size';
export class GoalError extends Error {
  constructor(readonly code: GoalIssue) {
    super(code);
  }
}
/** What would keep a backup with this goal from being restored. */
export function goalIssue(g: Goal): GoalIssue | null {
  const days = [g.date, g.startsOn, ...g.sections.map((s) => s.day)];
  if (!days.every((d) => !d || isTypedDay(d))) return 'date';
  return goalSchema.safeParse(g).success ? null : 'size';
}
export function checkGoal(g: Goal): void {
  const issue = goalIssue(g);
  if (issue) throw new GoalError(issue);
}

const ref = { id, profileId: id, goalId: id };
export const profileDataSchema = z
  .object({
    profile: profileSchema,
    subjects: z.array(subjectSchema).max(200),
    goals: z.array(goalSchema).max(5000),
    ticks: z.array(
      z.object({ ...ref, stepId: id, taskId: id, day, at: time, undoneAt: time.optional() }),
    ),
    ratings: z.array(
      z.object({
        ...ref,
        stepId: id,
        level: z.union([three, z.literal(4)]),
        proof: z.boolean(),
        at: time,
        undoneAt: time.optional(),
      }),
    ),
    opened: z.array(z.object({ ...ref, sectionId: id })),
    results: z.array(z.object({ ...ref, sectionId: id, outcome: three, at: time })),
    learnDays: z.array(z.object({ profileId: id, day })),
    freeDays: z
      .array(z.object({ id, profileId: id, from: day, to: day }).refine((r) => r.from <= r.to))
      .max(500),
    earned: z.array(z.object({ profileId: id, badgeId: z.string().max(60), at: time })),
    plans: z.array(
      z.object({
        profileId: id,
        day,
        items: z.array(z.object({ goalId: id, stepId: id, taskId: id })),
      }),
    ),
  })
  .refine((d) => {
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
  }) satisfies z.ZodType<unknown>;

const pathTask = z.object({ text, book: text.optional(), minutes: minutes.optional() });
export const pathGoalSchema = z.object({
  subjectKey: z.string().max(40),
  subjectName: z.string().max(60).optional(),
  type: goalType,
  repeat: repeat.optional(),
  typeLabel: text.optional(),
  title: text.min(1),
  grade: z.number().int().min(1).max(13).optional(),
  source: text.default(''),
  sections: z
    .array(
      z.object({
        title: text,
        steps: z
          .array(
            z.object({
              title: text.min(1),
              kind: kind.default('learn'),
              example: text.optional(),
              hint: text.optional(),
              hidden: z.boolean().optional(),
              tasks: z.array(pathTask).max(LIMITS.tasks).default([]),
            }),
          )
          .max(LIMITS.steps),
      }),
    )
    .max(LIMITS.sections)
    .refine(withinLimits),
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
export function parse<T>(schema: z.ZodType<T>, raw: unknown): T {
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
