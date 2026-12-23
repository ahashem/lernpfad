import { isTypedDay } from '../domain/dates.ts';
import type { Goal } from '../domain/types.ts';
import { goalSchema } from './schema.ts';

export type GoalIssue = 'date' | 'size';
export class GoalError extends Error {
  constructor(readonly code: GoalIssue) {
    super(code);
  }
}
/** What would keep a backup with this goal from being restored. */
export function goalIssue(g: Goal): GoalIssue | null {
  const days = [g.date, g.expectedWeek, g.startsOn, ...g.sections.map((s) => s.day)];
  if (!days.every((d) => !d || isTypedDay(d))) return 'date';
  return goalSchema.safeParse(g).success ? null : 'size';
}
export function checkGoal(g: Goal): void {
  const issue = goalIssue(g);
  if (issue) throw new GoalError(issue);
}
