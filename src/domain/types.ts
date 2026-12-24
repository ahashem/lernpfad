export type ID = string;
export type Day = string; // 'YYYY-MM-DD' in local time
export type Level = 1 | 2 | 3 | 4;
export type Outcome = 1 | 2 | 3; // 1 lief gut, 2 ging so, 3 schwer
export type StageId = 'S1' | 'S2' | 'S3' | 'S4' | 'S5';
export type Skin = 'wald' | 'heft';
export const SCHOOL_TYPES = ['grundschule', 'gymnasium', 'other'] as const;
export type SchoolType = (typeof SCHOOL_TYPES)[number];
export type GoalType = 'exam' | 'vocab' | 'test' | 'homework' | 'project' | 'routine';
/** How often a task can be ticked: once per goal, per day, or per week from Monday to Sunday. */
export type Repeat = 'once' | 'daily' | 'weekly';
/** Tasks for one weekday; 0 means the day is free. */
export type DayLoad = 0 | 1 | 2 | 3;
export type StepKind = 'learn' | 'mock' | 'review';

/** Learning days per week to choose from. */
export const WEEK_GOALS = [3, 4, 5, 6] as const;

export const SWATCHES = [
  'red',
  'orange',
  'amber',
  'olive',
  'leaf',
  'green',
  'emerald',
  'teal',
  'cyan',
  'blue',
  'indigo',
  'violet',
  'magenta',
  'rose',
  'slate',
  'brown',
] as const;
export type SwatchId = (typeof SWATCHES)[number];

export interface DayRange {
  from: Day;
  to: Day;
}

/** What the app shows a new child once: the tour, a note at the first face and one on the first finished day. */
export const INTRO = ['tour', 'face', 'day'] as const;
export type IntroPart = (typeof INTRO)[number];

/** Single stage values that a parent changed (section 5). Missing ones follow the stage. */
export interface StageOverrides {
  bodyPx?: 16 | 18 | 20;
  header?: 'art' | 'compact';
  taskMinutes?: number;
  mockMinutes?: number;
  readAloud?: boolean;
  celebration?: 'full' | 'reduced' | 'toast';
  examWord?: string;
  /** More room between letters, words and lines. */
  wideText?: boolean;
  /** No motion and no confetti, whatever the device says. */
  calm?: boolean;
}

export interface Profile {
  id: ID;
  nickname: string;
  emoji: string;
  grade: number;
  /** Missing: not answered. It decides which official topics fit and is never shared. */
  schoolType?: SchoolType;
  stage: StageId;
  region: string | null;
  scaleId: string;
  motto: string;
  skin: Skin;
  weekGoal: (typeof WEEK_GOALS)[number];
  tasksPerDay: 1 | 2 | 3;
  editGate: 'hold' | 'none';
  overrides?: StageOverrides;
  /** Seven values, Monday first. Missing means tasksPerDay on every day. */
  tasksByWeekday?: DayLoad[];
  /** What of the introduction is still to come. Missing: nothing, as for every child from before it existed. */
  intro?: IntroPart[];
  /** When the last backup file was written, for the 14-day reminder. */
  lastBackupAt?: number;
  /** The school year that was started last, and what that start changed. Missing: the year of createdAt. */
  year?: { schoolYear: string; before?: YearBefore };
  createdAt: number;
  updatedAt: number;
}
/** The settings that a new school year can replace. */
export type YearSettings = Pick<
  Profile,
  'grade' | 'stage' | 'scaleId' | 'motto' | 'skin' | 'weekGoal' | 'tasksPerDay' | 'editGate'
>;
/** What undoing the start of a school year needs. The lists hold subjects. */
export interface YearBefore {
  schoolYear: string;
  profile: Partial<YearSettings>;
  /** Set only if the start changed the school type. null: it was not answered before. */
  schoolType?: SchoolType | null;
  archived: ID[];
  revived: ID[];
  added: ID[];
}
export interface Book {
  title: string;
  kind: string;
}
export interface Subject {
  id: ID;
  profileId: ID;
  key: string;
  name: string;
  short: string;
  color: SwatchId;
  icon: string;
  core: boolean;
  order: number;
  archived: boolean;
  books: Book[];
}
export interface Task {
  id: ID;
  text: string;
  book?: string;
  minutes?: number;
  archived?: boolean;
}
export interface Step {
  archived?: boolean;
  id: ID;
  title: string;
  kind: StepKind;
  example?: string;
  hint?: string;
  hidden?: boolean;
  tasks: Task[];
}
export interface Section {
  id: ID;
  title: string;
  day?: Day;
  steps: Step[];
}
export interface Goal {
  id: ID;
  profileId: ID;
  /** A plan entry may belong to no subject. */
  subjectId?: ID;
  type: GoalType;
  typeLabel?: string;
  title: string;
  target: string;
  date: Day | null;
  windowText?: string;
  /** Monday of the week the test is expected in. Counts only while there is no date. */
  expectedWeek?: Day;
  locked: boolean;
  provisional: boolean;
  placeholder: boolean;
  repeat: Repeat;
  /** The days of a daily routine, 0 = Monday. Missing: every day. */
  weekdays?: number[];
  startsOn?: Day;
  source: string;
  sections: Section[];
  /** The school year it was put away with, such as '2026-27'. Missing: current. */
  shelvedIn?: string;
  /** Optional note about the result, free text (section 8). */
  resultNote?: string;
  doneAt?: number;
  /** After this test the child did not want the offer to plan the week. */
  offerDismissed?: boolean;
  createdAt: number;
  updatedAt: number;
}
// Records are never deleted one by one. Taking one back marks it, so two copies can be combined later.
export interface Tick {
  id: ID;
  profileId: ID;
  goalId: ID;
  stepId: ID;
  taskId: ID;
  day: Day;
  at: number;
  undoneAt?: number;
}
export interface Rating {
  id: ID;
  profileId: ID;
  goalId: ID;
  stepId: ID;
  level: Level;
  proof: boolean;
  at: number;
  undoneAt?: number;
}
export interface Opened {
  id: ID;
  profileId: ID;
  goalId: ID;
  sectionId: ID;
}
export interface Result {
  id: ID;
  profileId: ID;
  goalId: ID;
  sectionId: ID;
  outcome: Outcome;
  at: number;
}
export interface LearnDay {
  profileId: ID;
  day: Day;
}
/** Days off that a parent entered, for a trip or an illness. */
export interface FreeDay extends DayRange {
  id: ID;
  profileId: ID;
}
export interface Earned {
  profileId: ID;
  badgeId: string;
  at: number;
}
export interface PlanItem {
  goalId: ID;
  stepId: ID;
  taskId: ID;
}
export interface TodayPlan {
  profileId: ID;
  day: Day;
  items: PlanItem[];
}

/** What one child took over from an opened pack. Undoing it needs nothing else. */
export interface Adoption {
  profileId: ID;
  at: number;
  goals: ID[];
  /** New subjects, each with how it looked when it was made. */
  added: { id: ID; made: string }[];
  revived: ID[];
}

export interface ProfileData {
  profile: Profile;
  subjects: Subject[];
  goals: Goal[];
  ticks: Tick[];
  ratings: Rating[];
  opened: Opened[];
  results: Result[];
  learnDays: LearnDay[];
  freeDays: FreeDay[];
  earned: Earned[];
  plans: TodayPlan[];
}

/** What the rules need to know about the world outside the records. */
export interface Ctx {
  today: Day;
  now: number;
  /** Sundays, holidays, days off and weekdays without tasks never break a routine run. */
  isFree: (day: Day) => boolean;
}

/** Topics in our own words. Always shown as suggestions, and never tied to a test. */
export interface Suggestions {
  retrieved: Day;
  /** The topics of a book are in the order most schools teach them. */
  ordered: boolean;
  books: { textbook: string | null; topics: string[] }[];
}
/** An entry of the file with the official topics: a pack, and the states and school type it is for. */
export interface OfficialPack {
  regions: string[];
  schoolType: string;
  pack: { title: string; grade?: number; subjects: { key?: string; topics?: Suggestions }[] };
}
/** An entry of the file with the daily routines: a pack with one routine, and the stages it is for. */
export interface RoutinePack {
  stages: string[];
  /** The suggested days, 0 = Monday. Missing: every day. */
  days?: number[];
  pack: {
    title: string;
    subjects: { goals: { source?: string; sections: { steps: { title: string }[] }[] }[] }[];
  };
}
