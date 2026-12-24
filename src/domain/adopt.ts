import { addDays, mondayOf } from './dates.ts';
import { dayState } from './today.ts';
import type { Day } from './types.ts';

/** Monday of a week of a pack. Week 1 is the week of `start`. */
export const weekStart = (start: Day, week: number): Day =>
  addDays(mondayOf(start), 7 * (week - 1));

const SCHOOL_DAYS = 5;
/** Days for something wanted `perWeek` times: the emptiest school days first, spread over the week. */
function proposeDays(load: readonly (number | null)[], perWeek: number, perDay: number): number[] {
  return [0, 2, 4, 1, 3, 5, 6]
    .filter((day) => (perWeek > SCHOOL_DAYS || day < SCHOOL_DAYS) && !dayState(load[day]!, perDay))
    .sort((a, b) => load[a]! - load[b]!)
    .slice(0, perWeek)
    .sort((a, b) => a - b);
}

/** A routine of a pack that looks for days. */
export interface Wish {
  perWeek: number;
  /** The days that the family chose, instead of a proposal. */
  picked: readonly number[] | undefined;
  /** Not ticked, so it takes no room. */
  off: boolean;
  /** Only a routine with one task takes a place in the week plan, so no day is ever full for this one. */
  several: boolean;
}

/**
 * Days for each routine, and why a day is closed to it. What the family chose counts first. Then each
 * proposal counts the ones before it, so that two routines never take the same last place.
 */
export function shareDays(
  load: readonly (number | null)[],
  wishes: readonly Wish[],
  perDay: number,
) {
  const add = (to: readonly (number | null)[], days: readonly number[], n = 1) =>
    to.map((entries, i) => (entries !== null && days.includes(i) ? entries + n : entries));
  const room = ({ several }: Wish) => (several ? Infinity : perDay);
  let taken = [...load];
  const byHand = wishes.map((wish) => {
    const days = (wish.picked ?? []).filter((day) => !dayState(taken[day]!, room(wish)));
    if (!wish.off && !wish.several) taken = add(taken, days);
    return days;
  });
  const chosen = taken;
  return wishes.map((wish, i) => {
    const others = wish.off || wish.several ? chosen : add(chosen, byHand[i]!, -1);
    const blocked = others.map((entries) => dayState(entries, room(wish)));
    if (wish.picked) return { days: byHand[i]!, blocked };
    const days = proposeDays(taken, wish.perWeek, room(wish));
    if (!wish.off && !wish.several) taken = add(taken, days);
    return { days, blocked };
  });
}
