import { templateSections } from '../../config/templates.ts';
import { buildProgress, flatSteps, type FlatStep, type Progress } from '../../domain/progress.ts';
import type { Goal, Level } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';

const LEVELS: readonly Level[] = [4, 3];

let ids = 0;
const inSample = { profileId: 'sample', goalId: 'sample' };

/** A test with the app's own general study steps. It is only drawn, never saved. */
export const SAMPLE_GOAL: Goal = {
  id: inSample.goalId,
  profileId: inSample.profileId,
  subjectId: '',
  type: 'test',
  title: t.goalType.test,
  target: '',
  date: null,
  locked: false,
  provisional: false,
  placeholder: true,
  repeat: 'once',
  source: '',
  sections: templateSections('test', () => `sample-${ids++}`),
  createdAt: 0,
  updatedAt: 0,
};

const walked = (level: Level, i: number) => {
  const { step }: FlatStep = flatSteps(SAMPLE_GOAL)[i]!;
  return { ...inSample, id: step.id, stepId: step.id, taskId: step.tasks[0]!.id, level, at: 0 };
};
const done = LEVELS.map(walked);

export const SAMPLE_PROGRESS: Progress = buildProgress({
  ticks: done.map((x) => ({ ...x, day: '2026-01-01' })),
  ratings: done.map((x) => ({ ...x, proof: false })),
});
