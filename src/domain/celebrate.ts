import type { BadgeId } from '../config/badges.ts';
import { cupIndex, safeStepsBySubject } from './badges.ts';
import {
  activeSections,
  activeSteps,
  buildProgress,
  complete,
  countGoal,
  countSection,
  countStep,
  flatSteps,
  levelOf,
  type Progress,
} from './progress.ts';
import { daysThisWeek } from './routine.ts';
import type { Ctx, Day, Goal, ID, ProfileData } from './types.ts';
import { stepAccess } from './unlock.ts';

export type Celebration =
  | { kind: 'cup'; subjectId: ID; cup: number }
  | { kind: 'goal-super' | 'goal-done'; goalId: ID }
  | { kind: 'mock'; goalId: ID; stepId: ID }
  | { kind: 'section-done' | 'section-safe'; goalId: ID; sectionId: ID }
  | { kind: 'week' }
  | { kind: 'badge'; badgeId: BadgeId }
  | { kind: 'opened'; count: number };

export type CelebrationSize = 'large' | 'medium' | 'small' | 'toast';
export const sizeOf = (c: Celebration): CelebrationSize => {
  switch (c.kind) {
    case 'cup':
    case 'goal-super':
      return 'large';
    case 'goal-done':
    case 'mock':
    case 'week':
      return 'medium';
    case 'section-done':
    case 'section-safe':
    case 'badge':
      return 'small';
    case 'opened':
      return 'toast';
  }
};

interface Snapshot {
  cups: Map<ID, number>;
  events: Map<string, Celebration>; // key to event, in order of the priority list
  open: Set<string>;
}

/** What has been reached in one goal, with its place in the priority list. */
function goalEvents(g: Goal, p: Progress, today: Day): [rank: number, event: Celebration][] {
  const out: [number, Celebration][] = [],
    steps = flatSteps(g),
    goalId = g.id;
  // A routine is done every day, that is no event of its own.
  if (g.repeat === 'daily') return out;
  if (steps.length && steps.every((s) => levelOf(p, goalId, s.step.id) === 4))
    out.push([0, { kind: 'goal-super', goalId }]);
  for (const { step } of steps)
    if (step.kind === 'mock' && complete(countStep(p, g, step, today)))
      out.push([2, { kind: 'mock', goalId, stepId: step.id }]);
  for (const s of activeSections(g))
    if (activeSteps(s).every((x) => (levelOf(p, goalId, x.id) ?? 0) >= 3))
      out.push([4, { kind: 'section-safe', goalId, sectionId: s.id }]);
  // Finished homework is simply finished.
  if (g.type === 'homework') return out;
  if (complete(countGoal(p, g, today))) out.push([1, { kind: 'goal-done', goalId }]);
  for (const s of activeSections(g))
    if (complete(countSection(p, g, s, today)))
      out.push([3, { kind: 'section-done', goalId, sectionId: s.id }]);
  return out;
}

function snapshot(d: ProfileData, ctx: Ctx): Snapshot {
  const p = buildProgress(d);
  const cups = new Map([...safeStepsBySubject(d, p)].map(([s, n]) => [s, cupIndex(n)]));
  const ranked = d.goals.flatMap((g) => goalEvents(g, p, ctx.today));
  if (daysThisWeek(d.learnDays, ctx.today) >= d.profile.weekGoal)
    ranked.push([5, { kind: 'week' }]);
  for (const e of d.earned) ranked.push([6, { kind: 'badge', badgeId: e.badgeId as BadgeId }]);
  ranked.sort((a, b) => a[0] - b[0]);
  const open = new Set<string>();
  for (const g of d.goals)
    for (const [stepId, a] of stepAccess(g, p, d.opened, ctx.today))
      if (a === 'open') open.add(`${g.id}/${stepId}`);
  return { cups, open, events: new Map(ranked.map(([, c]) => [JSON.stringify(c), c])) };
}

/** Exactly one celebration per action: the most important thing that is new. */
export function celebrate(before: ProfileData, after: ProfileData, ctx: Ctx): Celebration | null {
  const a = snapshot(before, ctx),
    b = snapshot(after, ctx);
  for (const [subjectId, cup] of b.cups)
    if (cup > (a.cups.get(subjectId) ?? 0)) return { kind: 'cup', subjectId, cup };
  for (const [key, c] of b.events) if (!a.events.has(key)) return c;
  const count = [...b.open].filter((k) => !a.open.has(k)).length;
  return count > 0 ? { kind: 'opened', count } : null;
}
