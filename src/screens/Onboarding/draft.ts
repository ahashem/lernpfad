import { STAGES, stageForGrade } from '../../config/stages.ts';
import { SUGGESTIONS, type SubjectKey } from '../../config/subjects.ts';
import {
  INTRO,
  type GoalType,
  type IntroPart,
  type SchoolType,
  type StageId,
} from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';

const FIRST_GRADE = 5;

/** The answers so far. Nothing is saved before the last step. */
export interface Draft {
  nickname: string;
  emoji: string;
  grade: number;
  stage: StageId;
  region: string;
  schoolType?: SchoolType;
  scaleId: string;
  keys: readonly SubjectKey[];
  custom: readonly string[];
  /** Typed as an own subject, but not added yet. It counts all the same. */
  own: string;
  type: GoalType;
  /** Name of the chosen subject. Falls back to the first one when it is no longer chosen. */
  subject: string;
  date: string;
  intro: IntroPart[];
}

/** A new grade brings the suggestions of its stage. */
export function gradeValues(
  grade: number,
): Pick<Draft, 'grade' | 'stage' | 'scaleId' | 'keys' | 'type'> {
  const stage = stageForGrade(grade);
  return {
    grade,
    stage,
    scaleId: STAGES[stage].scaleId,
    keys: SUGGESTIONS[stage].core,
    type: STAGES[stage].firstGoal,
  };
}

export const startDraft = (): Draft => ({
  ...gradeValues(FIRST_GRADE),
  nickname: '',
  emoji: '🦊',
  region: '',
  custom: [],
  own: '',
  subject: '',
  date: '',
  intro: [...INTRO],
});

export function chosenSubjects({
  stage,
  keys,
  custom,
  own,
}: Draft): { source: SubjectKey | { name: string }; name: string }[] {
  const suggested = SUGGESTIONS[stage].all
    .filter((k) => keys.includes(k))
    .map((k) => ({ source: k, name: t.subject[k][0] }));
  const names = new Set([...custom, own.trim()].filter((name) => name !== ''));
  for (const { name } of suggested) names.delete(name);
  return [...suggested, ...[...names].map((name) => ({ source: { name }, name }))];
}
