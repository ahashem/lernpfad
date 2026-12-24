import { stageOf } from '../config/stages.ts';
import { SUBJECTS, type SubjectKey } from '../config/subjects.ts';
import { templateSections } from '../config/templates.ts';
import { weekStart } from '../domain/adopt.ts';
import type { Adoption, Day, Goal, ID, Subject } from '../domain/types.ts';
import { asMade, planUndo, type Undo } from '../domain/undo.ts';
import { read, write } from './index.ts';
import { newId } from './newId.ts';
import type { Pack, PackGoal, PackSubject } from './packSchema.ts';
import { goalFromPath } from './pathfile.ts';
import { checkGoal } from './goalCheck.ts';
import { dropAdoption, noteAdoption } from './shelf.ts';
import { loadAll, loadProfile, type ShelfRow, type Tx } from './store.ts';
import { makeSubject } from './subjects.ts';

/** What one adoption takes from one subject of a pack. */
export interface Part {
  entry: PackSubject;
  /** An own subject, or null for a new one. */
  subjectId: ID | null;
  goals: Choice[];
}
export interface Choice {
  goal: PackGoal;
  /** For a routine on chosen days. */
  weekdays?: number[];
}

const same = (a = '', b = '') => a.trim().toLowerCase() === b.trim().toLowerCase();

/** The child's own subject for an entry of a pack, also one that was put away. */
export const ownSubject = (
  subjects: readonly Subject[],
  { key, name }: PackSubject,
): Subject | undefined =>
  subjects.find((s) => s.key === key) ?? subjects.find((s) => !!name && same(s.name, name));

/** `subjectId` is undefined for what belongs to no subject, and null for a subject still to be made. */
export const hasAlready = (
  goals: readonly Goal[],
  subjectId: ID | null | undefined,
  { type, title }: PackGoal,
): boolean =>
  goals.some(
    (g) => !g.shelvedIn && g.subjectId === subjectId && g.type === type && same(g.title, title),
  );

function newSubject(profileId: ID, { key, name, books }: PackSubject, all: Subject[]): Subject {
  const preset = SUBJECTS.some((s) => s.key === key);
  const made = makeSubject(profileId, preset ? (key as SubjectKey) : { name: name! }, all);
  return { ...made, name: name!, books: books ?? [] };
}

/** The weeks of the pack, counted from the family's week 1. A test rests until its week is near. */
function timing({ goal, weekdays }: Choice, start: Day): Partial<Goal> {
  const monday = goal.week === undefined ? undefined : weekStart(start, goal.week);
  if (goal.type !== 'routine') return { locked: true, ...(monday ? { expectedWeek: monday } : {}) };
  return { ...(weekdays ? { weekdays } : {}), ...(monday ? { startsOn: monday } : {}) };
}

function newGoal(
  p: PackGoal,
  profileId: ID,
  subjectId: ID | undefined,
  routine: 'habit' | 'routine',
): Goal {
  const sections = p.sections ?? templateSections(p.type, newId, routine);
  const repeat = p.repeat ?? (p.type === 'routine' ? 'daily' : 'once');
  const goal = goalFromPath(
    { ...p, repeat, source: p.source ?? '', sections },
    profileId,
    subjectId,
    null,
  );
  return { ...goal, placeholder: !p.sections };
}

/** Everything that was chosen, or nothing. What is there already is left out, and nothing changes it. */
export const adoptPack = (
  profileId: ID,
  pack: Pack,
  parts: readonly Part[],
  start: Day,
): Promise<void> =>
  write(async (tx) => {
    const { profile, subjects, goals } = (await loadProfile(tx, profileId))!;
    const { routine } = stageOf(profile);
    const all = [...subjects];
    const done: Adoption = { profileId, at: Date.now(), goals: [], added: [], revived: [] };
    for (const { entry, subjectId, goals: chosen } of parts) {
      // A pack may name a new subject twice.
      let own = all.find((s) =>
        subjectId ? s.id === subjectId : !subjects.includes(s) && same(s.name, entry.name),
      );
      const target = entry.name ? (own?.id ?? null) : undefined;
      const fresh = chosen.filter((c) => !hasAlready(goals, target, c.goal));
      if (!fresh.length) continue;
      if (own?.archived) {
        await tx.put('subjects', { ...own, archived: false });
        done.revived.push(own.id);
      }
      if (!own && entry.name) {
        own = newSubject(profileId, entry, all);
        await tx.add('subjects', [own]);
        all.push(own);
        done.added.push({ id: own.id, made: asMade(own) });
      }
      for (const c of fresh) {
        const goal = { ...newGoal(c.goal, profileId, own?.id, routine), ...timing(c, start) };
        checkGoal(goal);
        await tx.add('goals', [goal]);
        done.goals.push(goal.id);
      }
    }
    if (done.goals.length) await noteAdoption(tx, pack, done);
  });

/** A pack with one test or routine, saved as the form made it. */
export const adoptGoal = (pack: Pack, goal: Goal): Promise<void> =>
  write(async (tx) => {
    checkGoal(goal);
    await tx.add('goals', [goal]);
    const { id, profileId, createdAt: at } = goal;
    await noteAdoption(tx, pack, { profileId, at, goals: [id], added: [], revived: [] });
  });

export type UndoPreview = Undo & { subjects: Subject[] };
async function planned(tx: Tx, shelfId: ID, profileId: ID) {
  const row: ShelfRow | undefined = await tx.get('shelf', shelfId);
  const adoption = row?.adopted?.find((a) => a.profileId === profileId);
  const d = adoption && (await loadAll(tx, profileId));
  return d ? { row: row!, d, undo: planUndo(d, adoption) } : null;
}

/** What "Rückgängig machen" would do now. null if there is nothing to take back. */
export const previewUndo = (shelfId: ID, profileId: ID): Promise<UndoPreview | null> =>
  read(async (tx) => {
    const p = await planned(tx, shelfId, profileId);
    return p && { ...p.undo, subjects: p.d.subjects };
  });

/** Takes back what nobody has used or changed. Ticks, ratings and so XP are not touched. */
export const undoAdoption = (shelfId: ID, profileId: ID): Promise<void> =>
  write(async (tx) => {
    const p = await planned(tx, shelfId, profileId);
    if (!p) return;
    const { row, d, undo } = p;
    const gone = new Set(undo.gone.map((g) => g.id));
    for (const g of undo.gone) await tx.del('goals', g);
    for (const plan of d.plans) {
      const items = plan.items.filter((i) => !gone.has(i.goalId));
      if (items.length === plan.items.length) continue;
      // An empty plan would stand for the whole day. Without one the app builds it again.
      await (items.length ? tx.put('plans', { ...plan, items }) : tx.del('plans', plan));
    }
    for (const s of undo.removed) await tx.del('subjects', s);
    for (const s of undo.shelved) await tx.put('subjects', { ...s, archived: true });
    await dropAdoption(tx, row, profileId);
  });
