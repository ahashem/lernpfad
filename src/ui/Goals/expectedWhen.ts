import { addDays, fromDay } from '../../domain/dates.ts';
import { dueDay } from '../../domain/progress.ts';
import type { Day, Goal } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';

/** The school days of the week a test without a date is expected in. */
export function expectedWhen(g: Goal, today: Day): string | null {
  if (g.date || g.expectedWeek === undefined) return null;
  if (today > dueDay(g)!) return t.expected.open;
  const format = (day: Day) => t.common.dayMonth(fromDay(day));
  return t.expected.about(format(g.expectedWeek), format(addDays(g.expectedWeek, 4)));
}
