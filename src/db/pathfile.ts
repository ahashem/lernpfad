import { withTask } from '../domain/checklist.ts';
import type { Day, Goal, ID, Profile, Subject } from '../domain/types.ts';
import { newId } from './newId.ts';
import { envelope, FileError, readJson } from './files.ts';
import { LIMITS, parse, pathGoalSchema, type PathGoal } from './schema.ts';
import type * as z from 'zod/mini';

export const PATH_FORMAT = 'lernpfad-path';
export const PATH_VERSION = 1;

const opt = <K extends string, V>(key: K, value: V | undefined | '') =>
  value ? ({ [key]: value } as Record<K, V>) : {};

/** The checklist that is shared: field by field, and nothing that was archived. */
export const sharedSections = (goal: Goal): PathGoal['sections'] =>
  goal.sections
    .map((s) => ({
      title: s.title,
      steps: s.steps
        .filter((x) => !x.archived)
        .map((x) => ({
          title: x.title,
          kind: x.kind,
          ...opt('example', x.example),
          ...opt('hint', x.hint),
          ...opt('hidden', x.hidden),
          tasks: x.tasks
            .filter((k) => !k.archived)
            .map((k) => ({
              text: k.text,
              ...opt('book', k.book),
              ...opt('minutes', k.minutes),
            })),
        })),
    }))
    .filter((s) => s.steps.length > 0);

/** Built field by field, so nothing about the child can slip in: no IDs, dates, target, progress or profile. */
export function exportPath(
  goal: Goal,
  subject: Subject,
  { grade }: Pick<Profile, 'grade'>,
): { format: string; version: number; goal: PathGoal } {
  return {
    format: PATH_FORMAT,
    version: PATH_VERSION,
    goal: {
      subjectKey: subject.key.startsWith('x-') ? 'x' : subject.key,
      subjectName: subject.name,
      type: goal.type,
      ...opt('repeat', goal.repeat === 'once' ? '' : goal.repeat),
      ...opt('typeLabel', goal.typeLabel),
      title: goal.title,
      grade,
      source: goal.source,
      sections: sharedSections(goal),
    },
  };
}

export async function readPath(file: Blob): Promise<PathGoal> {
  const o = envelope(await readJson(file, LIMITS.pathBytes), PATH_FORMAT, PATH_VERSION);
  const goal = parse(pathGoalSchema as unknown as z.ZodMiniType<PathGoal>, o.goal);
  if (!goal.sections.some((s) => s.steps.length)) throw new FileError('broken');
  return goal;
}

/** The own subject that a shared goal most likely belongs to. */
export const matchSubject = (subjects: Subject[], p: PathGoal): ID =>
  (subjects.find((x) => x.key === p.subjectKey || x.name === p.subjectName) ?? subjects[0])?.id ??
  '';

/** Always a new goal with new IDs; nothing that exists is overwritten. */
export function goalFromPath(
  p: Omit<PathGoal, 'subjectKey' | 'subjectName' | 'grade'>,
  profileId: ID,
  subjectId: ID | undefined,
  date: Day | null,
): Goal {
  const now = Date.now();
  return {
    id: newId(),
    profileId,
    ...(subjectId ? { subjectId } : {}),
    type: p.type,
    ...(p.typeLabel ? { typeLabel: p.typeLabel } : {}),
    title: p.title,
    target: '',
    date,
    locked: false,
    provisional: false,
    placeholder: false,
    repeat: p.repeat ?? 'once',
    source: p.source,
    createdAt: now,
    updatedAt: now,
    sections: p.sections.map((s) => ({
      id: newId(),
      title: s.title,
      steps: s.steps.map((x) =>
        withTask({ ...x, id: newId(), tasks: x.tasks.map((k) => ({ ...k, id: newId() })) }, newId),
      ),
    })),
  };
}
