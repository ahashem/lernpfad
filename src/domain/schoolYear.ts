import { schoolYearOf, toDay } from './dates.ts';
import type { Day, Goal, ID, Profile, ProfileData } from './types.ts';

/** Without a started year, a child is in the school year in which the profile was made. */
export const yearOf = ({ year, createdAt }: Pick<Profile, 'year' | 'createdAt'>): string =>
  year?.schoolYear ?? schoolYearOf(toDay(new Date(createdAt)));

/** The year that can be started now: the current one, or the coming one early. Null if that was already started. */
export function nextYear(profile: Pick<Profile, 'year' | 'createdAt'>, today: Day): string | null {
  const now = schoolYearOf(today),
    own = yearOf(profile);
  if (own < now) return now;
  return own === now ? schoolYearOf(`${Number(now.slice(0, 4)) + 1}-08-01`) : null;
}

/** Everything of the old year, except running routines of subjects that go on. */
export function goalsToShelve(
  d: Pick<ProfileData, 'goals' | 'subjects'>,
  archive: readonly ID[],
): Goal[] {
  const goesOn = new Set(
    d.subjects.filter((s) => !s.archived && !archive.includes(s.id)).map((s) => s.id),
  );
  return d.goals.filter(
    (g) =>
      !g.shelvedIn && !(g.type === 'routine' && g.doneAt === undefined && goesOn.has(g.subjectId)),
  );
}
