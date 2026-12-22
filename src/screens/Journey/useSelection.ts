import { useCallback, useMemo, useState } from 'react';
import { useApp } from '../../app/context.ts';
import { flatSteps } from '../../domain/progress.ts';
import type { Goal, ID } from '../../domain/types.ts';
import { nextStepId, stepAccess, type StepAccess } from '../../domain/unlock.ts';
import { groupOf } from '../../ui/Goals/Goals.tsx';

interface Selection {
  subjectId: ID | null;
  goalId: ID | null;
  stepId: ID | null;
}
const NONE: Selection = { subjectId: null, goalId: null, stepId: null };

/** What is picked on the journey, in memory only. Without a choice: the next test and its next step. */
export function useSelection(): {
  subjectId: ID | null;
  goals: Goal[];
  goal: Goal | null;
  step: ID | null;
  access: Map<ID, StepAccess>;
  select: (patch: Partial<Selection>) => void;
} {
  const { data, progress, ctx } = useApp();
  const [picked, setPicked] = useState(NONE);
  const select = useCallback(
    (patch: Partial<Selection>) => setPicked((old) => ({ ...old, ...patch })),
    [],
  );
  const goals = useMemo(
    () => data.goals.filter((g) => !picked.subjectId || g.subjectId === picked.subjectId),
    [data.goals, picked.subjectId],
  );
  const goal =
    goals.find((g) => g.id === picked.goalId) ??
    goals.find((g) => groupOf(g, ctx.today) === 'main') ??
    goals[0] ??
    null;
  const access = useMemo(
    () => (goal ? stepAccess(goal, progress, data.opened, ctx.today) : new Map<ID, StepAccess>()),
    [goal, progress, data.opened, ctx.today],
  );
  const ids = goal ? flatSteps(goal).map((x) => x.step.id) : [];
  const step =
    ids.find((id) => id === picked.stepId) ??
    (goal && nextStepId(goal, progress, access, ctx.today)) ??
    ids[0] ??
    null;
  return { subjectId: picked.subjectId, goals, goal, step, access, select };
}
