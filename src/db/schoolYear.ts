import { stageForGrade } from '../config/stages.ts';
import { stageValues } from '../domain/newProfile.ts';
import { goalsToShelve, yearOf } from '../domain/schoolYear.ts';
import type {
  Goal,
  ID,
  Profile,
  SchoolType,
  Subject,
  YearBefore,
  YearSettings,
} from '../domain/types.ts';
import { write } from './index.ts';
import { loadAll } from './store.ts';

export interface YearStart {
  schoolYear: string;
  grade: number;
  /** Missing: the answer stays as it is. null: the parent took it back. */
  schoolType?: SchoolType | null;
  /** Whether the settings follow the stage of the new grade. */
  useStage: boolean;
  /** Subjects that are put away, come back or are new. */
  archive: ID[];
  revive: ID[];
  add: Subject[];
  /** A routine that the family wants to begin with. */
  routine?: Goal;
}

/** A new answer for the school type, and what undoing it needs. Without one, nothing changes. */
function schoolChange({ schoolType }: Profile, answer: YearStart['schoolType']) {
  const old = schoolType ?? null;
  if (answer === undefined || answer === old) return { now: {}, before: {} };
  return { now: { schoolType: answer ?? undefined }, before: { schoolType: old } };
}
/** The school type belongs to the grade, so an undo takes it back with it. */
const schoolBack = ({ schoolType }: YearBefore): Partial<Profile> =>
  schoolType === undefined ? {} : { schoolType: schoolType ?? undefined };

/** Puts the old year away. No tick, rating, badge or finish date is touched, so XP and cups stay. */
export const startYear = (id: ID, start: YearStart): Promise<void> =>
  write(async (tx) => {
    const d = await loadAll(tx, id);
    if (!d) return;
    const { profile } = d,
      { grade, archive, revive, add } = start,
      old = yearOf(profile),
      school = schoolChange(profile, start.schoolType);
    if (start.schoolYear <= old) return; // a second tap
    for (const g of goalsToShelve(d, start)) await tx.put('goals', { ...g, shelvedIn: old });
    for (const s of d.subjects)
      if (archive.includes(s.id) || revive.includes(s.id))
        await tx.put('subjects', { ...s, archived: archive.includes(s.id) });
    await tx.add('subjects', add);
    if (start.routine) await tx.add('goals', [start.routine]);
    // A year within the same stage leaves the family's own motto and settings alone.
    const follow = start.useStage && stageForGrade(grade) !== profile.stage;
    const given: Partial<YearSettings> = { ...(follow ? stageValues(grade) : {}), grade };
    const replaced = Object.keys(given).map((k) => [k, profile[k as keyof YearSettings]]);
    // The parent's own overrides and weekdays stay in both cases.
    await tx.put('profiles', {
      ...profile,
      ...given,
      ...school.now,
      year: {
        schoolYear: start.schoolYear,
        before: {
          schoolYear: old,
          profile: Object.fromEntries(replaced) as Partial<YearSettings>,
          ...school.before,
          archived: archive,
          revived: revive,
          added: add.map((s) => s.id),
        },
      },
      updatedAt: Date.now(),
    });
  });

/** Takes the latest start back. What was added or changed since then stays. */
export const undoYear = (id: ID): Promise<void> =>
  write(async (tx) => {
    const d = await loadAll(tx, id),
      before = d?.profile.year?.before;
    if (!d || !before) return;
    const { profile } = d;
    const current = new Set(d.goals.filter((g) => !g.shelvedIn).map((g) => g.subjectId)),
      used = new Set(d.goals.map((g) => g.subjectId));
    for (const { shelvedIn, ...g } of d.goals)
      if (shelvedIn === before.schoolYear) await tx.put('goals', g);
    for (const s of d.subjects) {
      if (before.archived.includes(s.id)) await tx.put('subjects', { ...s, archived: false });
      if (before.revived.includes(s.id) && !current.has(s.id))
        await tx.put('subjects', { ...s, archived: true });
      if (before.added.includes(s.id) && !used.has(s.id) && !s.books.length)
        await tx.del('subjects', s);
    }
    const given: Partial<Profile> = { ...stageValues(profile.grade), grade: profile.grade };
    const unchanged = Object.entries(before.profile).filter(
      ([k]) => profile[k as keyof YearSettings] === given[k as keyof YearSettings],
    );
    await tx.put('profiles', {
      ...profile,
      ...(Object.fromEntries(unchanged) as Partial<YearSettings>),
      ...schoolBack(before),
      year: { schoolYear: before.schoolYear },
      updatedAt: Date.now(),
    });
  });
