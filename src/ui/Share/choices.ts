import { hasAlready, type Part } from '../../db/adopt.ts';
import { sectionsOf } from '../../db/pack.ts';
import type { Pack, PackGoal } from '../../db/packSchema.ts';
import { shareDays, weekStart, type Wish } from '../../domain/adopt.ts';
import { addDays } from '../../domain/dates.ts';
import { planLoad } from '../../domain/today.ts';
import type { Day, ID, ProfileData } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { keyOf } from './PackList.tsx';

/** What the family did on the screen so far. */
export interface Ticks {
  off: ReadonlySet<string>;
  picked: Readonly<Record<string, number[]>>;
  /** A day in week 1. */
  start: Day;
  /** For each subject of the pack: undefined for none, null for a new one. */
  targets: readonly (ID | null | undefined)[];
}

export const isEveryDay = (g: PackGoal): boolean =>
  g.type === 'routine' && g.repeat !== 'weekly' && !g.perWeek;

/** For each test and routine of the pack: its week, its days and why it cannot be taken. */
export function choicesOf(
  pack: Pack,
  data: ProfileData,
  { off, picked, start, targets }: Ticks,
  { today, perDay, already }: { today: Day; perDay: number; already: string },
) {
  const all = pack.subjects.flatMap((subject, i) =>
    subject.goals.map((goal, j) => ({
      goal,
      subject: i,
      key: keyOf(i, j),
      already: hasAlready(data.goals, targets[i], goal),
    })),
  );
  // A pack written by hand may give a test a number of days. Only a routine has any.
  const looking = all.filter(
    ({ goal, already }) =>
      !already && goal.type === 'routine' && goal.perWeek && goal.repeat !== 'weekly',
  );
  const wishes: Wish[] = looking.map(({ goal, key }) => ({
    perWeek: goal.perWeek!,
    picked: picked[key],
    off: off.has(key),
    several: sectionsOf(goal).flatMap((x) => x.steps.flatMap((y) => y.tasks)).length !== 1,
  }));
  const shared = shareDays(planLoad(data, today), wishes, perDay);
  return all.map((x) => {
    const plan = shared[looking.indexOf(x)];
    const monday = x.goal.week === undefined ? undefined : weekStart(start, x.goal.week);
    const past = x.goal.type !== 'routine' && !!monday && addDays(monday, 6) < today;
    let why: string | undefined;
    if (x.already) why = already;
    else if (past) why = t.adopt.past;
    else if (plan && !plan.days.length) why = picked[x.key] ? t.adopt.noDay : t.adopt.full;
    return { ...x, monday, plan, why, taken: !why && !off.has(x.key) };
  });
}
export type Choices = ReturnType<typeof choicesOf>;

/** What is taken over with these ticks. */
export const partsOf = (pack: Pack, targets: Ticks['targets'], choices: Choices): Part[] =>
  pack.subjects.map((entry, i) => ({
    entry,
    subjectId: targets[i] ?? null,
    goals: choices
      .filter((c) => c.subject === i && c.taken)
      .map(({ goal, plan }) => ({ goal, ...(plan ? { weekdays: plan.days } : {}) })),
  }));
