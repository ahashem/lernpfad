import { withTask } from './checklist.ts';
import { isTypedDay, mondayOf } from './dates.ts';
import { isTest } from './progress.ts';
import type { Day, Goal, ID, Section, Step, Task } from './types.ts';

/** Drops empty rows, trims texts and removes empty optional fields before saving. */
function tidy(sections: readonly Section[], newId: () => ID): Section[] {
  return sections
    .map((x): Section => ({
      id: x.id,
      title: x.title.trim(),
      ...(x.day ? { day: x.day } : {}),
      steps: x.steps
        .filter((y) => y.archived || y.title.trim())
        .map((y): Step => ({
          id: y.id,
          title: y.title.trim(),
          kind: y.kind,
          ...(y.archived ? { archived: true } : {}),
          ...(y.hidden ? { hidden: true } : {}),
          ...(y.example?.trim() ? { example: y.example.trim() } : {}),
          ...(y.hint?.trim() ? { hint: y.hint.trim() } : {}),
          tasks: y.tasks
            .filter((k) => k.archived || k.text.trim())
            .map((k): Task => ({
              id: k.id,
              text: k.text.trim(),
              ...(k.book ? { book: k.book } : {}),
              ...(k.minutes ? { minutes: k.minutes } : {}),
              ...(k.archived ? { archived: true } : {}),
            })),
        }))
        .map((y) => withTask(y, newId)),
    }))
    .filter((x) => x.steps.length > 0);
}

/** Any day of the week counts. A mistyped one stays as it is, so that saving rejects it. */
function weekOf(draft: Goal, day: Day | undefined): Pick<Goal, 'expectedWeek'> {
  if (!day || !isTest(draft)) return {};
  return { expectedWeek: isTypedDay(day) ? mondayOf(day) : day };
}

/** Turns what the form holds into a goal. An empty checklist becomes the neutral template. */
export function finishDraft(
  draft: Goal,
  {
    title,
    template,
    touched,
    newId,
  }: { title: string; template: () => Section[]; touched: boolean; newId: () => ID },
): Goal {
  const sections = tidy(draft.sections, newId),
    empty = !sections.some((x) => x.steps.some((y) => !y.archived));
  const { typeLabel, windowText, expectedWeek, startsOn, weekdays, ...rest } = draft;
  const onDays = draft.type === 'routine' && draft.repeat === 'daily' && weekdays?.length;
  return {
    ...rest,
    title: draft.title.trim() || title,
    target: draft.target.trim(),
    source: draft.source.trim(),
    sections: empty ? [...sections, ...template()] : sections,
    placeholder: empty || (draft.placeholder && !touched),
    ...(typeLabel?.trim() ? { typeLabel: typeLabel.trim() } : {}),
    ...(windowText?.trim() ? { windowText: windowText.trim() } : {}),
    ...weekOf(draft, expectedWeek),
    ...(startsOn ? { startsOn } : {}),
    ...(onDays ? { weekdays } : {}),
  };
}
