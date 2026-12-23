import { stageOf } from '../config/stages.ts';
import { SUBJECTS, type SubjectKey } from '../config/subjects.ts';
import { templateSections } from '../config/templates.ts';
import type { Goal, ID, Subject } from '../domain/types.ts';
import { write } from './index.ts';
import { newId } from './newId.ts';
import type { PackGoal, PackSubject } from './packSchema.ts';
import { goalFromPath } from './pathfile.ts';
import { checkGoal } from './schema.ts';
import { loadProfile } from './store.ts';
import { makeSubject } from './subjects.ts';

/** What one adoption takes from one subject of a pack. */
export interface Part {
  entry: PackSubject;
  /** An own subject, or null for a new one. */
  subjectId: ID | null;
  goals: PackGoal[];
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

/** A test rests until somebody enters its date. */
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
  return { ...goal, locked: p.type !== 'routine', placeholder: !p.sections };
}

/** Everything that was chosen, or nothing. What is there already is left out, and nothing changes it. */
export const adoptPack = (profileId: ID, parts: readonly Part[]): Promise<void> =>
  write(async (tx) => {
    const { profile, subjects, goals } = (await loadProfile(tx, profileId))!;
    const { routine } = stageOf(profile);
    const all = [...subjects];
    for (const { entry, subjectId, goals: chosen } of parts) {
      // A pack may name a new subject twice.
      let own = all.find((s) =>
        subjectId ? s.id === subjectId : !subjects.includes(s) && same(s.name, entry.name),
      );
      const target = entry.name ? (own?.id ?? null) : undefined;
      const fresh = chosen.filter((g) => !hasAlready(goals, target, g));
      if (!fresh.length) continue;
      if (own?.archived) await tx.put('subjects', { ...own, archived: false });
      if (!own && entry.name) {
        own = newSubject(profileId, entry, all);
        await tx.add('subjects', [own]);
        all.push(own);
      }
      for (const g of fresh) {
        const goal = newGoal(g, profileId, own?.id, routine);
        checkGoal(goal);
        await tx.add('goals', [goal]);
      }
    }
  });
