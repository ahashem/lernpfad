import { STAGES, stageForGrade } from '../../config/stages.ts';
import { SUGGESTIONS, type SubjectKey } from '../../config/subjects.ts';
import type { GoalType, StageId } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';

const FIRST_GRADE = 5;

/** The answers so far. Nothing is saved before the last step. */
export interface Draft {
  nickname: string;
  emoji: string;
  grade: number;
  stage: StageId;
  region: string;
  scaleId: string;
  keys: readonly SubjectKey[];
  custom: readonly string[];
  type: GoalType;
  /** Position in the list of chosen subjects */
  subject: number;
  date: string;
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
  subject: 0,
  date: '',
});

export const chosenSubjects = ({
  stage,
  keys,
  custom,
}: Draft): { source: SubjectKey | { name: string }; name: string }[] => [
  ...SUGGESTIONS[stage].all
    .filter((k) => keys.includes(k))
    .map((k) => ({ source: k, name: t.subject[k][0] })),
  ...custom.map((name) => ({ source: { name }, name })),
];
