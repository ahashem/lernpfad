import { t } from '../i18n/index.ts';
import type { GoalType, Profile, Skin, StageId } from '../domain/types.ts';

export type CelebrationMode = 'full' | 'reduced' | 'toast';

export interface Stage {
  id: StageId;
  /** Which stops the tour of the app has, and how it speaks. */
  tour: 'first' | 'reader' | 'teen';
  grades: readonly [number, number];
  skin: Skin;
  bodyPx: 16 | 18 | 20;
  header: 'art' | 'compact';
  tasksPerDay: Profile['tasksPerDay'];
  taskMinutes: number;
  mockMinutes: number;
  weekGoal: Profile['weekGoal'];
  readAloud: boolean;
  celebration: CelebrationMode;
  /** Offered first when a child is set up. Grades 1 and 2 rarely write tests. */
  firstGoal: GoalType;
  /** Which wording a new routine starts with. */
  routine: 'habit' | 'routine';
  editGate: Profile['editGate'];
  /** Reads the screens for parents with "du". */
  student: boolean;
  /** A child may enter the next test alone, without parent mode. */
  childTests: boolean;
  /** A child may plan the week alone. Below that a parent does it with them. */
  childPlans: boolean;
  /** Plan entries on one day, on top of the tasks of the day. */
  planPerDay: number;
  scaleId: string;
}

/** The only place where a grade turns into behaviour. The wording per stage is in i18n (t.stage). */
export const STAGES: Record<StageId, Stage> = {
  S1: {
    id: 'S1',
    tour: 'first',
    grades: [1, 2],
    skin: 'wald',
    bodyPx: 20,
    header: 'art',
    tasksPerDay: 1,
    taskMinutes: 5,
    mockMinutes: 20,
    weekGoal: 3,
    readAloud: true,
    celebration: 'full',
    editGate: 'hold',
    student: false,
    childTests: false,
    firstGoal: 'routine',
    routine: 'habit',
    childPlans: false,
    planPerDay: 1,
    scaleId: 'none',
  },
  S2: {
    id: 'S2',
    tour: 'first',
    grades: [3, 4],
    skin: 'wald',
    bodyPx: 18,
    header: 'art',
    tasksPerDay: 2,
    taskMinutes: 8,
    mockMinutes: 30,
    weekGoal: 4,
    readAloud: true,
    celebration: 'full',
    editGate: 'hold',
    student: false,
    childTests: false,
    firstGoal: 'exam',
    routine: 'habit',
    childPlans: false,
    planPerDay: 2,
    scaleId: 'de-1-6',
  },
  S3: {
    id: 'S3',
    tour: 'reader',
    grades: [5, 6],
    skin: 'wald',
    bodyPx: 16,
    header: 'art',
    tasksPerDay: 3,
    taskMinutes: 10,
    mockMinutes: 45,
    weekGoal: 4,
    readAloud: false,
    celebration: 'full',
    editGate: 'hold',
    student: false,
    childTests: true,
    firstGoal: 'exam',
    routine: 'routine',
    childPlans: true,
    planPerDay: 2,
    scaleId: 'de-1-6',
  },
  S4: {
    id: 'S4',
    tour: 'teen',
    grades: [7, 10],
    skin: 'heft',
    bodyPx: 16,
    header: 'compact',
    tasksPerDay: 3,
    taskMinutes: 15,
    mockMinutes: 45,
    weekGoal: 4,
    readAloud: false,
    celebration: 'reduced',
    editGate: 'none',
    student: true,
    childTests: true,
    firstGoal: 'exam',
    routine: 'routine',
    childPlans: true,
    planPerDay: 2,
    scaleId: 'de-1-6',
  },
  S5: {
    id: 'S5',
    tour: 'teen',
    grades: [11, 13],
    skin: 'heft',
    bodyPx: 16,
    header: 'compact',
    tasksPerDay: 3,
    taskMinutes: 25,
    mockMinutes: 90,
    weekGoal: 5,
    readAloud: false,
    celebration: 'toast',
    editGate: 'none',
    student: true,
    childTests: true,
    firstGoal: 'exam',
    routine: 'routine',
    childPlans: true,
    planPerDay: 2,
    scaleId: 'de-0-15',
  },
};
export const STAGE_IDS = Object.keys(STAGES) as StageId[];

export const MIN_GRADE = 1;
export const MAX_GRADE = 13;
export const GRADES: readonly number[] = Array.from(
  { length: MAX_GRADE - MIN_GRADE + 1 },
  (_, i) => MIN_GRADE + i,
);
export const stageForGrade = (grade: number): StageId =>
  STAGE_IDS.find((id) => grade <= STAGES[id].grades[1]) ?? 'S5';

/** rowH: row height of the path map; large text needs more room for labels. */
export type EffectiveStage = Stage & {
  examWord: string;
  rowH: number;
  wideText: boolean;
  calm: boolean;
};
/** Stage defaults with the parent's own values on top. */
export function stageOf(profile: Pick<Profile, 'stage' | 'overrides'>): EffectiveStage {
  const base = STAGES[profile.stage],
    o = profile.overrides ?? {};
  const bodyPx = o.bodyPx ?? base.bodyPx;
  const rowH = bodyPx === 20 ? 220 : bodyPx === 18 ? 205 : 190;
  return {
    ...base,
    examWord: t.stage[profile.stage].exam,
    wideText: false,
    calm: false,
    ...o,
    bodyPx,
    rowH,
  };
}
