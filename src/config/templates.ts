import type { GoalType, ID, Section, StepKind } from '../domain/types.ts';
import { t } from '../i18n/index.ts';

/**
 * The only built-in content: generic "how to study" steps, the same for every subject.
 * Each entry becomes one step with one task of the same wording.
 */
const KINDS: Partial<Record<string, StepKind>> = {
  'exam/1/2': 'mock',
  'vocab/2/0': 'review',
  'test/1/1': 'review',
  'exam/2/0': 'review',
  'project/2/0': 'review',
};

/** The routine step that keeps a subject going after a test. */
export const reviseText = (routine: 'habit' | 'routine'): string =>
  t.template[routine][0]!.steps[routine === 'habit' ? 0 : 2]!;

export function templateSections(
  type: GoalType,
  newId: () => ID,
  routine: 'habit' | 'routine' = 'routine',
): Section[] {
  return t.template[type === 'routine' ? routine : type].map((s, si) => ({
    id: newId(),
    title: s.title,
    steps: s.steps.map((title, i) => ({
      id: newId(),
      title,
      kind: KINDS[`${type}/${si}/${i}`] ?? 'learn',
      tasks: [{ id: newId(), text: title }],
    })),
  }));
}
