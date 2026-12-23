import { z } from 'zod';
import { goalType, LIMITS, pathStep, withinLimits } from './schema.ts';
import { isDay } from '../domain/dates.ts';

export const PACK_FORMAT = 'tagesetappe-pack';
/**
 * Goes up whenever an older app would lose or misread something. A new field also has to be added
 * to linkRows.ts, with a new link version: a link drops what it does not list.
 */
export const PACK_VERSION = 1;
const MAX_GOALS = 200;

const text = z.string().max(LIMITS.text);
const title = text.min(1);
const books = z.array(z.object({ title, kind: text.default('') })).max(50);

const goal = z.object({
  /** Homework belongs to one day of one child. */
  type: goalType.exclude(['homework']),
  typeLabel: text.optional(),
  title,
  /** Weeks from the first week of the pack. A routine starts in it, everything else is expected in it. */
  week: z.number().int().min(1).max(60).optional(),
  repeat: z.enum(['once', 'daily', 'weekly']).optional(),
  /** Days a week of a daily routine. The family picks which. Missing: every day. */
  perWeek: z.number().int().min(1).max(6).optional(),
  source: text.optional(),
  /** Missing: the app's general steps. */
  sections: z
    .array(z.object({ title: text, steps: z.array(pathStep).min(1).max(LIMITS.steps) }))
    .min(1)
    .max(LIMITS.sections)
    .refine(withinLimits)
    .optional(),
});
const subject = z
  .object({
    /** Missing for what belongs to no subject. */
    name: z.string().min(1).max(60).optional(),
    /** Also there for one of the app's own subjects. An app that does not know it uses the name. */
    key: z.string().max(40).optional(),
    books: books.optional(),
    /** Topics to choose from, one list per textbook. */
    topics: z
      .object({
        retrieved: z.string().refine(isDay),
        ordered: z.boolean(),
        books: z
          .array(z.object({ textbook: text.nullable(), topics: z.array(title).min(1).max(60) }))
          .min(1)
          .max(20),
      })
      .optional(),
    goals: z.array(goal).max(MAX_GOALS).default([]),
  })
  .refine((s) => s.key === undefined || s.name !== undefined);
export const packSchema = z
  .object({
    format: z.literal(PACK_FORMAT),
    version: z.literal(PACK_VERSION),
    title,
    grade: z.number().int().min(1).max(13).optional(),
    subjects: z.array(subject).min(1).max(40),
  })
  .check((ctx) => {
    const goals = ctx.value.subjects.reduce((sum, s) => sum + s.goals.length, 0);
    // Reported like a list that is too long, so the family reads "too many entries".
    if (goals > MAX_GOALS)
      ctx.issues.push({ code: 'too_big', maximum: MAX_GOALS, origin: 'array', input: goals });
  })
  .refine((p) => p.subjects.some((s) => s.goals.length || s.topics));
export type Pack = z.infer<typeof packSchema>;
export type PackSubject = Pack['subjects'][number];
export type PackGoal = PackSubject['goals'][number];
