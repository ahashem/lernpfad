import { STAGES, stageForGrade } from '../config/stages.ts';
import { t } from '../i18n/index.ts';
import type { Profile, YearSettings } from './types.ts';

export type StageValues = Omit<YearSettings, 'grade'>;

export function stageValues(grade: number): StageValues {
  const s = STAGES[stageForGrade(grade)];
  return {
    stage: s.id,
    scaleId: s.scaleId,
    motto: t.stage[s.id].motto,
    skin: s.skin,
    weekGoal: s.weekGoal,
    tasksPerDay: s.tasksPerDay,
    editGate: s.editGate,
  };
}

/** Corrects the grade. Values that still are the suggestion for the old grade follow, a parent's own stay. */
export function correctGrade(profile: Profile, grade: number): Partial<Profile> {
  const old = stageValues(profile.grade),
    next = stageValues(grade);
  const keys = (Object.keys(old) as (keyof StageValues)[]).filter((k) => profile[k] === old[k]);
  return { ...Object.fromEntries(keys.map((k) => [k, next[k]])), grade };
}

const REPLACED_EMOJI: Record<string, string> = { '🦄': '🦒', '🎸': '🧩', '🍀': '🍓', '🌈': '☀️' };

/** Swaps a picture that the app no longer offers for the one that took its place. */
export const currentEmoji = (emoji: string): string => REPLACED_EMOJI[emoji] ?? emoji;
