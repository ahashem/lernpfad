import { addDays, fromDay } from '../../domain/dates.ts';
import { dueDay } from '../../domain/progress.ts';
import type { Day, Goal } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';

const format = (day: Day) => t.common.dayMonth(fromDay(day));
/** The school days of the week that starts on this Monday. */
export const schoolWeek = (monday: Day): string =>
  t.expected.about(format(monday), format(addDays(monday, 4)));

/** The week a test without a date is expected in. */
export function expectedWhen(g: Goal, today: Day): string | null {
  if (g.date || g.expectedWeek === undefined) return null;
  if (today > dueDay(g)!) return t.expected.open;
  return schoolWeek(g.expectedWeek);
}
