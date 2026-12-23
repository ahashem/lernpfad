import { addDays, firstDayOf, schoolYearOf, toDay } from './dates.ts';
import { dueDay } from './progress.ts';
import type { Day, Goal, ID, Profile, ProfileData } from './types.ts';

/** Without a started year, a child is in the school year in which the profile was made. */
export const yearOf = ({ year, createdAt }: Pick<Profile, 'year' | 'createdAt'>): string =>
  year?.schoolYear ?? schoolYearOf(toDay(new Date(createdAt)));

/** The year that can be started now: the current one, or the coming one early. Null if that was already started. */
export function nextYear(profile: Pick<Profile, 'year' | 'createdAt'>, today: Day): string | null {
  const now = schoolYearOf(today),
    own = yearOf(profile);
  if (own < now) return now;
  return own === now ? schoolYearOf(addDays(firstDayOf(now), 366)) : null;
}

/** Everything of the old year. In subjects that go on, running routines and goals with a date in the new year stay. */
export function goalsToShelve(
  d: Pick<ProfileData, 'goals' | 'subjects'>,
  { schoolYear, archive }: { schoolYear: string; archive: readonly ID[] },
): Goal[] {
  const goesOn = new Set(
      d.subjects.filter((s) => !s.archived && !archive.includes(s.id)).map((s) => s.id),
    ),
    first = firstDayOf(schoolYear);
  const stays = (g: Goal) =>
    (g.subjectId === undefined || goesOn.has(g.subjectId)) &&
    (g.type === 'routine' ? g.doneAt === undefined : (dueDay(g) ?? '') >= first);
  return d.goals.filter((g) => !g.shelvedIn && !stays(g));
}
