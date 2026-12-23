import type { Adoption, Goal, ID, ProfileData, Subject } from './types.ts';

/** While this stays the same, nobody has changed the subject. Its place in the list does not count. */
export const asMade = (s: Subject): string =>
  JSON.stringify([
    ...[s.name, s.short, s.color, s.icon, s.core, s.archived],
    s.books.map((b) => [b.title, b.kind]),
  ]);

export interface Undo {
  /** Tests and routines that nobody has used or changed. */
  gone: Goal[];
  /** Those that stay, because somebody has. */
  kept: Goal[];
  /** New subjects that nothing is left in. */
  removed: Subject[];
  /** Subjects that the pack brought back and that are put away again. */
  shelved: Subject[];
}

/** What taking an adoption back does. It needs every record of the child, also put away ones. */
export function planUndo(d: ProfileData, a: Adoption): Undo {
  const used = new Set([...d.ticks, ...d.ratings, ...d.opened, ...d.results].map((r) => r.goalId));
  const mine = d.goals.filter((g) => a.goals.includes(g.id));
  const kept = mine.filter((g) => used.has(g.id) || g.updatedAt !== g.createdAt || g.shelvedIn),
    gone = mine.filter((g) => !kept.includes(g));
  const left = d.goals.filter((g) => !gone.includes(g));
  const holds = (goals: Goal[], id: ID) => goals.some((g) => g.subjectId === id);
  const current = left.filter((g) => !g.shelvedIn);
  return {
    gone,
    kept,
    removed: d.subjects.filter(
      (s) => !holds(left, s.id) && a.added.some((x) => x.id === s.id && x.made === asMade(s)),
    ),
    shelved: d.subjects.filter(
      (s) => !s.archived && a.revived.includes(s.id) && !holds(current, s.id),
    ),
  };
}
