import * as z from 'zod/mini';
import { goalType, LIMITS, pathStep, range, withinLimits } from './schema.ts';
import { isDay } from '../domain/dates.ts';

export const PACK_FORMAT = 'tagesetappe-pack';
/**
 * Goes up whenever an older app would lose or misread something. A new field also has to be added
 * to linkRows.ts, with a new link version: a link drops what it does not list.
 */
export const PACK_VERSION = 1;
const MAX_GOALS = 200;

const text = z.string().check(z.maxLength(LIMITS.text));
const title = text.check(z.minLength(1));
const books = z.array(z.object({ title, kind: z._default(text, '') })).check(z.maxLength(50));

const goal = z.object({
  /** Homework belongs to one day of one child. */
  type: z.enum(Object.values(goalType.def.entries).filter((x) => x !== 'homework')),
  typeLabel: z.optional(text),
  title,
  /** Weeks from the first week of the pack. A routine starts in it, everything else is expected in it. */
  week: z.optional(range(1, 60)),
  repeat: z.optional(z.enum(['once', 'daily', 'weekly'])),
  /** Days a week of a daily routine. The family picks which. Missing: every day. */
  perWeek: z.optional(range(1, 6)),
  source: z.optional(text),
  /** Missing: the app's general steps. */
  sections: z.optional(
    z
      .array(
        z.object({
          title: text,
          steps: z.array(pathStep).check(z.minLength(1), z.maxLength(LIMITS.steps)),
        }),
      )
      .check(z.minLength(1), z.maxLength(LIMITS.sections), z.refine(withinLimits)),
  ),
});
const subject = z
  .object({
    /** Missing for what belongs to no subject. */
    name: z.optional(z.string().check(z.minLength(1), z.maxLength(60))),
    /** Also there for one of the app's own subjects. An app that does not know it uses the name. */
    key: z.optional(z.string().check(z.maxLength(40))),
    books: z.optional(books),
    /** Topics to choose from, one list per textbook. */
    topics: z.optional(
      z.object({
        retrieved: z.string().check(z.refine(isDay)),
        ordered: z.boolean(),
        books: z
          .array(
            z.object({
              textbook: z.nullable(text),
              topics: z.array(title).check(z.minLength(1), z.maxLength(60)),
            }),
          )
          .check(z.minLength(1), z.maxLength(20)),
      }),
    ),
    goals: z._default(z.array(goal).check(z.maxLength(MAX_GOALS)), []),
  })
  .check(z.refine((s) => s.key === undefined || s.name !== undefined));
export const packSchema = z
  .object({
    format: z.literal(PACK_FORMAT),
    version: z.literal(PACK_VERSION),
    title,
    grade: z.optional(range(1, 13)),
    subjects: z.array(subject).check(z.minLength(1), z.maxLength(40)),
  })
  .check((ctx) => {
    const goals = ctx.value.subjects.reduce((sum, s) => sum + s.goals.length, 0);
    // Reported like a list that is too long, so the family reads "too many entries".
    if (goals > MAX_GOALS)
      ctx.issues.push({ code: 'too_big', maximum: MAX_GOALS, origin: 'array', input: goals });
  })
  .check(z.refine((p) => p.subjects.some((s) => s.goals.length || s.topics)));
export type Pack = z.infer<typeof packSchema>;
export type PackSubject = Pack['subjects'][number];
export type PackGoal = PackSubject['goals'][number];
