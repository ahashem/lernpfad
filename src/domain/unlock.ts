import { diffDays } from './dates.ts';
import {
  activeSections,
  activeSteps,
  activeTasks,
  complete,
  countSection,
  countStep,
  dueDay,
  flatSteps,
  levelOf,
  type Progress,
} from './progress.ts';
import type { Day, Goal, ID, Opened } from './types.ts';

export const UNLOCK_DAYS = 21;
export type StepAccess = 'open' | 'notyet' | 'locked';

export function isGoalLocked(g: Goal, today: Day): boolean {
  // A routine has no date that could ever open it.
  if (g.type === 'routine') return g.startsOn !== undefined && today < g.startsOn;
  if (!g.locked) return false;
  const due = dueDay(g);
  return due === null || diffDays(today, due) > UNLOCK_DAYS;
}

/** Access per step. 'notyet' is only a suggestion: the child may open it anyway. */
export function stepAccess(
  g: Goal,
  p: Progress,
  opened: readonly Opened[],
  today: Day,
): Map<ID, StepAccess> {
  const out = new Map<ID, StepAccess>();
  const all = (a: StepAccess) => {
    for (const f of flatSteps(g)) out.set(f.step.id, a);
    return out;
  };
  if (isGoalLocked(g, today)) return all('locked');
  if (g.repeat === 'daily') return all('open');

  const openedIds = new Set(opened.filter((o) => o.goalId === g.id).map((o) => o.sectionId));
  const sections = activeSections(g);
  let previousStepDone = true;
  sections.forEach((s, i) => {
    const byChoiceOrDay = openedIds.has(s.id) || (s.day !== undefined && s.day <= today);
    if (g.placeholder) {
      for (const step of activeSteps(s)) {
        out.set(step.id, previousStepDone || byChoiceOrDay ? 'open' : 'notyet');
        const c = countStep(p, g, step, today);
        previousStepDone = c.total === 0 ? levelOf(p, g.id, step.id) !== null : complete(c);
      }
      return;
    }
    const prev = i > 0 ? countSection(p, g, sections[i - 1]!, today) : null;
    const open = !prev || byChoiceOrDay || prev.done * 2 >= prev.total;
    for (const step of activeSteps(s)) out.set(step.id, open ? 'open' : 'notyet');
  });
  return out;
}

/** The stop with the pulsing ring: first open step with something left to do. */
export function nextStepId(
  g: Goal,
  p: Progress,
  access: Map<ID, StepAccess>,
  today: Day,
): ID | null {
  for (const f of flatSteps(g)) {
    if (access.get(f.step.id) !== 'open') continue;
    if (activeTasks(f.step).length > 0) {
      if (!complete(countStep(p, g, f.step, today))) return f.step.id;
    } else if (levelOf(p, g.id, f.step.id) === null) return f.step.id;
  }
  return null;
}
