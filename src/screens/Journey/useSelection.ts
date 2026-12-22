import { useState } from 'react';
import { useApp } from '../../app/context.ts';
import { flatSteps, hasPath, nextPathGoal, openableGoals } from '../../domain/progress.ts';
import type { Goal, ID } from '../../domain/types.ts';
import { nextStepId, stepAccess, type StepAccess } from '../../domain/unlock.ts';

interface Selection {
  goalId: ID | null;
  stepId: ID | null;
  /** The path on screen. It stays while homework is picked. */
  pathId: ID | null;
}
const NONE: Selection = { goalId: null, stepId: null, pathId: null };

export interface JourneySelection {
  goals: Goal[];
  goal: Goal | null;
  pathGoal: Goal | null;
  pathAccess: Map<ID, StepAccess>;
  step: ID | null;
  access: Map<ID, StepAccess>;
  select: (patch: Partial<Selection>) => void;
}
/** What is picked on the journey, in memory only. Without a choice: the next test and its next step. */
export function useSelection(): JourneySelection {
  const { data, progress, ctx } = useApp();
  const [picked, setPicked] = useState(NONE);
  const goals = openableGoals(data);
  const select = (patch: Partial<Selection>) =>
    setPicked((old) => {
      const next = { ...old, ...patch };
      const goal = goals.find((g) => g.id === patch.goalId);
      if (patch.goalId === null) next.pathId = null;
      else if (goal && hasPath(goal)) next.pathId = goal.id;
      return next;
    });
  const accessOf = (g: Goal | null) =>
    g ? stepAccess(g, progress, data.opened, ctx.today) : new Map<ID, StepAccess>();
  // Goals of earlier years open on request, and are never picked by themselves.
  const current = goals.filter((g) => !g.shelvedIn),
    next = nextPathGoal(current, ctx.today);
  const goal = goals.find((g) => g.id === picked.goalId) ?? next ?? current[0] ?? null;
  const pathGoal =
    goal && hasPath(goal) ? goal : (goals.find((g) => g.id === picked.pathId) ?? next);
  const access = accessOf(goal);
  const ids = goal ? flatSteps(goal).map((x) => x.step.id) : [];
  const step =
    ids.find((id) => id === picked.stepId) ??
    (goal && nextStepId(goal, progress, access, ctx.today)) ??
    ids[0] ??
    null;
  const pathAccess = accessOf(pathGoal);
  return { goals, goal, pathGoal, pathAccess, step, access, select };
}
