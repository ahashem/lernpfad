import { STAGES, stageForGrade } from '../config/stages.ts';
import { t } from '../i18n/index.ts';
import type { YearSettings } from './types.ts';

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
