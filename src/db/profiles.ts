import { STAGES } from '../config/stages.ts';
import type { SubjectKey } from '../config/subjects.ts';
import { stageValues } from '../domain/newProfile.ts';
import type {
  Day,
  FreeDay,
  GoalType,
  ID,
  IntroPart,
  Profile,
  SchoolType,
  Subject,
} from '../domain/types.ts';
import { t } from '../i18n/index.ts';
import { defaultTitle, makeGoal } from './goals.ts';
import { write } from './index.ts';
import { newId } from './newId.ts';
import { LIMITS } from './schema.ts';
import { SaveError } from './files.ts';
import { checkGoal } from './goalCheck.ts';
import { forgetChild } from './shelf.ts';
import { insertProfile, removeProfile } from './store.ts';
import { makeSubject } from './subjects.ts';

export interface NewProfile {
  nickname: string;
  emoji: string;
  grade: number;
  region: string | null;
  schoolType?: SchoolType;
  scaleId: string;
  /** What the child is still to be shown. Missing: a start without the tour and the notes. */
  intro?: IntroPart[];
  subjects: (SubjectKey | { name: string })[];
  core: readonly SubjectKey[];
  goal: { type: GoalType; subject: number; date: Day | null } | null;
}
export async function createProfile(input: NewProfile): Promise<ID> {
  const now = Date.now(),
    id = newId();
  const profile: Profile = {
    id,
    nickname: input.nickname.trim(),
    emoji: input.emoji,
    grade: input.grade,
    ...stageValues(input.grade),
    region: input.region,
    ...(input.schoolType ? { schoolType: input.schoolType } : {}),
    scaleId: input.scaleId,
    ...(input.intro ? { intro: input.intro } : {}),
    createdAt: now,
    updatedAt: now,
  };
  const subjects: Subject[] = [];
  for (const s of input.subjects)
    subjects.push(makeSubject(id, s, subjects, typeof s === 'string' && input.core.includes(s)));
  const chosen = input.goal ? subjects[input.goal.subject] : undefined;
  const goals =
    input.goal && chosen
      ? [
          makeGoal(
            {
              profileId: id,
              subjectId: chosen.id,
              type: input.goal.type,
              title: defaultTitle(input.goal.type, chosen.name, t.stage[profile.stage].exam),
              date: input.goal.date,
            },
            STAGES[profile.stage].routine,
          ),
        ]
      : [];
  goals.forEach(checkGoal);
  await write((tx) =>
    insertProfile(tx, {
      profile,
      subjects,
      goals,
      ticks: [],
      ratings: [],
      opened: [],
      results: [],
      learnDays: [],
      freeDays: [],
      earned: [],
      plans: [],
    }),
  );
  return id;
}

type ProfilePatch = Partial<Omit<Profile, 'id'>>;
/** A change to a nested value is a function, so that it starts from what is stored now. */
export const updateProfile = (
  id: ID,
  change: ProfilePatch | ((p: Profile) => ProfilePatch),
): Promise<void> =>
  write(async (tx) => {
    const p = await tx.get('profiles', id);
    if (!p) return;
    const patch = typeof change === 'function' ? change(p) : change;
    await tx.put('profiles', { ...p, ...patch, updatedAt: Date.now() });
  });
/** This part of the introduction was shown. Without a part, all of it is over. */
export const endIntro = (id: ID, part?: IntroPart): Promise<void> =>
  write(async (tx) => {
    const p = await tx.get('profiles', id);
    if (p?.intro?.length)
      await tx.put('profiles', { ...p, intro: part ? p.intro.filter((x) => x !== part) : [] });
  });
export const deleteProfile = (id: ID): Promise<void> =>
  write(async (tx) => {
    await removeProfile(tx, id);
    await forgetChild(tx, id);
  });

export const addFreeDays = (row: FreeDay): Promise<void> =>
  write(async (tx) => {
    const all = await tx.where('freeDays', 'profileId', row.profileId);
    if (all.length >= LIMITS.freeDays) throw new SaveError('freeDays');
    await tx.put('freeDays', row);
  });
export const removeFreeDays = (row: FreeDay): Promise<void> =>
  write((tx) => tx.del('freeDays', row));
