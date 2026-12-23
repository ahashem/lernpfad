import { withTask } from '../domain/checklist.ts';
import type { Day, Goal, ID, Profile, Subject } from '../domain/types.ts';
import { newId } from './newId.ts';
import {
  envelope,
  FileError,
  LIMITS,
  parse,
  pathGoalSchema,
  readJson,
  type PathGoal,
} from './schema.ts';
import type { z } from 'zod';

export const PATH_FORMAT = 'lernpfad-path';
export const PATH_VERSION = 1;

/** Built field by field, so nothing about the child can slip in: no IDs, dates, target, progress or profile. */
export function exportPath(
  goal: Goal,
  subject: Subject,
  { grade }: Pick<Profile, 'grade'>,
): { format: string; version: number; goal: PathGoal } {
  const opt = <K extends string, V>(key: K, value: V | undefined | '') =>
    value ? ({ [key]: value } as Record<K, V>) : {};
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
      sections: goal.sections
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
        .filter((s) => s.steps.length > 0),
    },
  };
}

export async function readPath(file: Blob): Promise<PathGoal> {
  const o = envelope(await readJson(file, LIMITS.pathBytes), PATH_FORMAT, PATH_VERSION);
  return checkPathGoal(o.goal);
}

/** A goal from somebody else, from a file or a link. */
export function checkPathGoal(raw: unknown): PathGoal {
  const goal = parse(pathGoalSchema as unknown as z.ZodType<PathGoal>, raw);
  if (!goal.sections.some((s) => s.steps.length)) throw new FileError('broken');
  return goal;
}

/** The own subject that a shared goal most likely belongs to. */
export const matchSubject = (subjects: Subject[], p: PathGoal): ID =>
  (subjects.find((x) => x.key === p.subjectKey || x.name === p.subjectName) ?? subjects[0])?.id ??
  '';

/** Always a new goal with new IDs; nothing that exists is overwritten. */
export function goalFromPath(p: PathGoal, profileId: ID, subjectId: ID, date: Day | null): Goal {
  const now = Date.now();
  return {
    id: newId(),
    profileId,
    subjectId,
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
