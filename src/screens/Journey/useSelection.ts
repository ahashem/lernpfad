import { useState } from 'react';
import { useApp } from '../../app/context.ts';
import { activeGoals, flatSteps } from '../../domain/progress.ts';
import type { Goal, ID } from '../../domain/types.ts';
import { nextStepId, stepAccess, type StepAccess } from '../../domain/unlock.ts';
import { groupOf } from '../../ui/Goals/Goals.tsx';

interface Selection {
  subjectId: ID | null;
  goalId: ID | null;
  stepId: ID | null;
}
const NONE: Selection = { subjectId: null, goalId: null, stepId: null };

export interface JourneySelection {
  subjectId: ID | null;
  goals: Goal[];
  goal: Goal | null;
  step: ID | null;
  access: Map<ID, StepAccess>;
  select: (patch: Partial<Selection>) => void;
}
/** What is picked on the journey, in memory only. Without a choice: the next test and its next step. */
export function useSelection(): JourneySelection {
  const { data, progress, ctx } = useApp();
  const [picked, setPicked] = useState(NONE);
  const select = (patch: Partial<Selection>) => setPicked((old) => ({ ...old, ...patch }));
  const active = activeGoals(data);
  // A goal that was put away with its school year can still be opened, also if its subject is gone.
  const goals = data.goals.filter(
    (g) =>
      (g.shelvedIn || active.includes(g)) &&
      (!picked.subjectId || g.subjectId === picked.subjectId),
  );
  const goal =
    goals.find((g) => g.id === picked.goalId) ??
    goals.find((g) => groupOf(g, progress, ctx.today) === 'main') ??
    goals.find((g) => !g.shelvedIn) ??
    null;
  const access = goal
    ? stepAccess(goal, progress, data.opened, ctx.today)
    : new Map<ID, StepAccess>();
  const ids = goal ? flatSteps(goal).map((x) => x.step.id) : [];
  const step =
    ids.find((id) => id === picked.stepId) ??
    (goal && nextStepId(goal, progress, access, ctx.today)) ??
    ids[0] ??
    null;
  return { subjectId: picked.subjectId, goals, goal, step, access, select };
}
