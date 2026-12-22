import type { ProfileData } from './types.ts';

export const XP_PER_TICK = 5;
export const XP_PER_RATED_STEP = 5;
export const XP_PER_LEVEL = 150;
export const RANK_COUNT = 8;

/** The face that was chosen never matters, only that the child took stock. */
export function xpOf(d: Pick<ProfileData, 'ticks' | 'ratings'>): number {
  const rated = new Set(d.ratings.map((r) => `${r.goalId}/${r.stepId}`));
  return d.ticks.length * XP_PER_TICK + rated.size * XP_PER_RATED_STEP;
}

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
