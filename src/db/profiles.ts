import { STAGES } from '../config/stages.ts';
import type { SubjectKey } from '../config/subjects.ts';
import { stageValues } from '../domain/newProfile.ts';
import { isOver } from '../domain/progress.ts';
import type {
  Day,
  FreeDay,
  Goal,
  GoalType,
  ID,
  Profile,
  ProfileData,
  Subject,
} from '../domain/types.ts';
import { t } from '../i18n/index.ts';
import { defaultTitle, makeGoal } from './goals.ts';
import { write } from './index.ts';
import { newId } from './newId.ts';
import { checkGoal } from './schema.ts';
import { insertProfile, removeProfile } from './store.ts';
import { makeSubject } from './subjects.ts';

export interface NewProfile {
  nickname: string;
  emoji: string;
  grade: number;
  region: string | null;
  scaleId: string;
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
    scaleId: input.scaleId,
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

export const updateProfile = (id: ID, patch: Partial<Omit<Profile, 'id'>>): Promise<void> =>
  write(async (tx) => {
    const p = await tx.get('profiles', id);
    if (p) await tx.put('profiles', { ...p, ...patch, updatedAt: Date.now() });
  });
export const deleteProfile = (id: ID): Promise<void> => write((tx) => removeProfile(tx, id));

export const addFreeDays = (row: FreeDay): Promise<void> => write((tx) => tx.put('freeDays', row));
export const removeFreeDays = (row: FreeDay): Promise<void> =>
  write((tx) => tx.del('freeDays', row));

/* ---------- new school year ---------- */

export const openGoals = (d: ProfileData, today: Day): Goal[] =>
  d.goals.filter((g) => !isOver(g, today));

/** Old goals are put away; XP, badges and cups stay because no record is touched. */
export const startSchoolYear = (id: ID, grade: number, useStage: boolean): Promise<void> =>
  write(async (tx) => {
    const p = await tx.get('profiles', id);
    if (!p) return;
    const now = Date.now();
    for (const g of await tx.where('goals', 'profileId', id))
      if (g.doneAt === undefined) await tx.put('goals', { ...g, doneAt: now, updatedAt: now });
    // The parent's own overrides and weekdays stay in both cases.
    await tx.put('profiles', {
      ...p,
      ...(useStage ? stageValues(grade) : {}),
      grade,
      updatedAt: now,
    });
  });
