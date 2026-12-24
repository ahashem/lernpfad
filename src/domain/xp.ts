import type { Day, ID, ProfileData, Tick } from './types.ts';

const XP_PER_TICK = 5;
/** What daily routines without a subject bring in a day together. They never outweigh learning. */
const ROUTINE_XP_PER_DAY = 15;
/** Days before keep all their XP, so that no child sees less than before. */
const LIMITED_SINCE: Day = '2026-12-28';
const XP_PER_RATED_STEP = 5;
export const XP_PER_LEVEL = 150;
export const RANK_COUNT = 8;

/** The face that was chosen never matters, only that the child took stock. */
export function xpOf(
  d: Pick<ProfileData, 'goals' | 'ratings'> & { ticks: readonly Pick<Tick, 'goalId' | 'day'>[] },
): number {
  const habits = new Set(
    d.goals.filter((g) => g.repeat === 'daily' && !g.subjectId).map((g) => g.id),
  );
  const routines = new Map<Day, number>();
  let ticked = 0;
  for (const { goalId, day } of d.ticks)
    if (day >= LIMITED_SINCE && habits.has(goalId))
      routines.set(day, Math.min((routines.get(day) ?? 0) + XP_PER_TICK, ROUTINE_XP_PER_DAY));
    else ticked += XP_PER_TICK;
  for (const xp of routines.values()) ticked += xp;
  const rated = new Set(d.ratings.map((r) => `${r.goalId}/${r.stepId}`));
  return ticked + rated.size * XP_PER_RATED_STEP;
}
/** What the next tick in this goal brings today. */
export const xpOfNextTick = (d: ProfileData, goalId: ID, day: Day): number =>
  xpOf({ ...d, ticks: [...d.ticks, { goalId, day }] }) - xpOf(d);

export interface LevelInfo {
  level: number;
  rank: number;
  into: number;
  toNext: number;
}
export function levelInfo(xp: number): LevelInfo {
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  const into = xp % XP_PER_LEVEL;
  return { level, rank: Math.min(level, RANK_COUNT) - 1, into, toNext: XP_PER_LEVEL - into };
}
