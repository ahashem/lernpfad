import { makeIsFree } from '../../src/domain/dates.ts';
import type {
  Ctx,
  Day,
  Goal,
  Level,
  ProfileData,
  Rating,
  Section,
  Step,
  Tick,
} from '../../src/domain/types.ts';

let n = 0;
export const id = () => `id${++n}`;
export const step = (sid: string, tasks = 2, over: Partial<Step> = {}): Step => ({
  id: sid,
  title: `Title ${sid}`,
  kind: 'learn',
  tasks: Array.from({ length: tasks }, (_, i) => ({
    id: `${sid}t${i + 1}`,
    text: `Task ${sid} ${i + 1}`,
  })),
  ...over,
});
export const section = (sid: string, steps: Step[], over: Partial<Section> = {}): Section => ({
  id: sid,
  title: `Section ${sid}`,
  steps,
  ...over,
});
export const goal = (gid: string, sections: Section[], over: Partial<Goal> = {}): Goal => ({
  id: gid,
  profileId: 'p',
  subjectId: 'sub1',
  type: 'exam',
  title: `Goal ${gid}`,
  target: '',
  date: null,
  locked: false,
  provisional: false,
  placeholder: false,
  repeat: 'once',
  source: '',
  sections,
  createdAt: 0,
  updatedAt: 0,
  ...over,
});
export const at = (day: Day, h = 12) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y!, m! - 1, d!, h).getTime();
};
export const tick = (
  goalId: string,
  stepId: string,
  taskId: string,
  day: Day = '2026-12-22',
): Tick => ({ id: id(), profileId: 'p', goalId, stepId, taskId, day, at: at(day) });
export const rate = (
  goalId: string,
  stepId: string,
  level: Level,
  when = at('2026-12-22'),
): Rating => ({ id: id(), profileId: 'p', goalId, stepId, level, proof: false, at: when });
export const data = (over: Partial<ProfileData> = {}): ProfileData => ({
  profile: {
    id: 'p',
    nickname: 'Fuchs',
    emoji: '🦊',
    grade: 6,
    stage: 'S3',
    region: null,
    scaleId: 'de-1-6',
    motto: 'x',
    skin: 'wald',
    weekGoal: 4,
    tasksPerDay: 3,
    editGate: 'hold',
    createdAt: 0,
    updatedAt: 0,
  },
  subjects: ['sub1', 'sub2', 'sub3'].map((s, i) => ({
    id: s,
    profileId: 'p',
    key: s,
    name: s,
    short: s,
    color: 'red',
    icon: 'leaf',
    core: true,
    order: i,
    archived: false,
    books: [],
  })),
  goals: [],
  ticks: [],
  ratings: [],
  opened: [],
  results: [],
  learnDays: [],
  freeDays: [],
  earned: [],
  plans: [],
  ...over,
});
export const ctx = (today: Day = '2026-12-22', free: { from: Day; to: Day }[] = []): Ctx => ({
  today,
  now: at(today),
  isFree: makeIsFree(free),
});
