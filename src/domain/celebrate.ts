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
} from './progress.ts';
import { daysThisWeek } from './routine.ts';
import type { Ctx, ID, ProfileData } from './types.ts';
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

function snapshot(d: ProfileData, ctx: Ctx): Snapshot {
  const p = buildProgress(d);
  const cups = new Map([...safeStepsBySubject(d, p)].map(([s, n]) => [s, cupIndex(n)]));
  const lists: Celebration[][] = [[], [], [], [], [], [], []];
  const open = new Set<string>();
  for (const g of d.goals) {
    for (const [stepId, a] of stepAccess(g, p, d.opened, ctx.today))
      if (a === 'open') open.add(`${g.id}/${stepId}`);
    if (g.repeat === 'daily') continue; // a routine is done every day, that is no event of its own
    const steps = flatSteps(g);
    if (steps.length && steps.every((s) => levelOf(p, g.id, s.step.id) === 4))
      lists[0]!.push({ kind: 'goal-super', goalId: g.id });
    if (g.type !== 'homework' && complete(countGoal(p, g, ctx.today)))
      lists[1]!.push({ kind: 'goal-done', goalId: g.id });
    for (const s of steps)
      if (s.step.kind === 'mock' && complete(countStep(p, g, s.step, ctx.today)))
        lists[2]!.push({ kind: 'mock', goalId: g.id, stepId: s.step.id });
    for (const s of activeSections(g)) {
      if (g.type !== 'homework' && complete(countSection(p, g, s, ctx.today)))
        lists[3]!.push({ kind: 'section-done', goalId: g.id, sectionId: s.id });
      if (activeSteps(s).every((x) => (levelOf(p, g.id, x.id) ?? 0) >= 3))
        lists[4]!.push({ kind: 'section-safe', goalId: g.id, sectionId: s.id });
    }
  }
  if (daysThisWeek(d.learnDays, ctx.today) >= d.profile.weekGoal) lists[5]!.push({ kind: 'week' });
  for (const e of d.earned) lists[6]!.push({ kind: 'badge', badgeId: e.badgeId as BadgeId });
  return { cups, open, events: new Map(lists.flat().map((c) => [JSON.stringify(c), c])) };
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
