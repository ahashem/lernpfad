import type { Book, ID, Section, Step, StepKind, Task } from './types.ts';

const clean = (s: string) =>
  s
    .replace(/[|;\r\n]+/g, ',')
    .replace(/\s+/g, ' ')
    .trim();
const joined = (t: Pick<Task, 'text' | 'book'>) => clean(t.book ? `${t.book}: ${t.text}` : t.text);

/** The part before the first colon is a book only if the subject knows that book. */
function toTask(raw: string, books: readonly Book[], id: ID): Task {
  const i = raw.indexOf(':');
  const head = i > 0 ? raw.slice(0, i).trim() : '';
  const rest = i > 0 ? raw.slice(i + 1).trim() : '';
  return rest && books.some((b) => b.title === head)
    ? { id, book: head, text: rest }
    : { id, text: raw };
}

/** A step without tasks is one task of its own. Otherwise it could never be planned or ticked. */
export const withTask = (step: Step, newId: () => ID): Step =>
  step.tasks.some((t) => !t.archived)
    ? step
    : { ...step, tasks: [...step.tasks, { id: newId(), text: step.title }] };

export function sectionsToText(sections: readonly Section[]): string {
  return sections
    .map((s) => {
      const steps = s.steps
        .filter((x) => !x.archived)
        .map((x) => {
          const title = clean(x.title),
            tasks = x.tasks
              .filter((t) => !t.archived)
              .map(joined)
              .join('; ');
          const cells = [title, tasks === title ? '' : tasks, x.example ? clean(x.example) : ''];
          while (cells.length > 1 && !cells[cells.length - 1]) cells.pop();
          return cells.join(' | ');
        });
      return [`# ${clean(s.title)}`, ...steps].join('\n');
    })
    .join('\n\n');
}

export function parseChecklist(text: string, books: readonly Book[], newId: () => ID): Section[] {
  const out: Section[] = [];
  for (const line of text.split(/\r?\n/)) {
    const l = line.trim();
    if (!l) continue;
    if (/^#(\s|$)/.test(l)) {
      out.push({ id: newId(), title: l.slice(1).trim(), steps: [] });
      continue;
    }
    if (out.length === 0) out.push({ id: newId(), title: '', steps: [] });
    const [title = '', tasks = '', ...example] = l.split('|').map((c) => c.trim());
    if (!title) continue;
    const step: Step = {
      id: newId(),
      title,
      kind: 'learn',
      tasks: tasks
        .split(';')
        .map((t) => t.trim())
        .filter(Boolean)
        .map((t) => toTask(t, books, newId())),
    };
    const ex = example.filter(Boolean).join(' | ');
    if (ex) step.example = ex;
    out[out.length - 1]!.steps.push(withTask(step, newId));
  }
  return out.filter((s) => s.steps.length > 0);
}

/** Pairs new with old entries: same wording first, then same position, then a single leftover on each side. */
function pair<T>(olds: readonly T[], news: readonly T[], name: (t: T) => string): Map<T, T> {
  const map = new Map<T, T>();
  const free = new Set(olds);
  for (const n of news) {
    const o = olds.find((x) => free.has(x) && name(x) === name(n));
    if (o) {
      map.set(n, o);
      free.delete(o);
    }
  }
  news.forEach((n, i) => {
    const o = olds[i];
    if (!map.has(n) && o && free.has(o)) {
      map.set(n, o);
      free.delete(o);
    }
  });
  const left = news.filter((n) => !map.has(n));
  if (left.length === 1 && free.size === 1 && olds.length === news.length)
    map.set(left[0]!, [...free][0]!);
  return map;
}

export interface Merge {
  sections: Section[];
  kept: number;
  added: number;
  removed: number;
}

/** Pasting over an existing checklist keeps the IDs, and with them the progress, wherever it can. */
export function mergeChecklist(old: readonly Section[], parsed: readonly Section[]): Merge {
  const oldActive = old.map((s) => ({ ...s, steps: s.steps.filter((x) => !x.archived) }));
  const sectionPairs = pair(oldActive, parsed, (s) => clean(s.title));
  const stepPairs = new Map<Step, Step>();
  const used = new Set<ID>();
  const take = (n: Step, o: Step) => {
    stepPairs.set(n, o);
    used.add(o.id);
  };
  // identical title, first in the matching section, then anywhere
  for (const s of parsed) {
    const own = sectionPairs.get(s)?.steps ?? [];
    for (const n of s.steps) {
      const o = own.find((x) => !used.has(x.id) && clean(x.title) === clean(n.title));
      if (o) take(n, o);
    }
  }
  const allOld = oldActive.flatMap((s) => s.steps);
  for (const n of parsed.flatMap((s) => s.steps)) {
    if (stepPairs.has(n)) continue;
    const o = allOld.find((x) => !used.has(x.id) && clean(x.title) === clean(n.title));
    if (o) take(n, o);
  }
  // then by position within the section, then the single renamed one
  for (const s of parsed) {
    const own = sectionPairs.get(s)?.steps ?? [];
    s.steps.forEach((n, i) => {
      const o = own[i];
      if (!stepPairs.has(n) && o && !used.has(o.id)) take(n, o);
    });
    const left = s.steps.filter((n) => !stepPairs.has(n)),
      free = own.filter((o) => !used.has(o.id));
    if (left.length === 1 && free.length === 1 && own.length === s.steps.length)
      take(left[0]!, free[0]!);
  }
  const sections = parsed.map((s): Section => {
    const o = sectionPairs.get(s);
    return {
      ...s,
      id: o?.id ?? s.id,
      ...(o?.day ? { day: o.day } : {}),
      steps: s.steps.map((n): Step => {
        const os = stepPairs.get(n);
        if (!os) return n;
        const tasks = os.tasks.filter((t) => !t.archived);
        const tp = pair(tasks, n.tasks, joined);
        const { example: _old, ...rest } = os;
        return {
          ...rest,
          title: n.title,
          ...(n.example ? { example: n.example } : {}),
          tasks: n.tasks.map((t) => {
            const ot = tp.get(t);
            if (!ot) return t;
            return joined(ot) === joined(t)
              ? ot
              : { ...t, id: ot.id, ...(ot.minutes ? { minutes: ot.minutes } : {}) };
          }),
        };
      }),
    };
  });
  const kept = stepPairs.size,
    total = parsed.reduce((a, s) => a + s.steps.length, 0);
  return { sections, kept, added: total - kept, removed: allOld.length - used.size };
}

/** Removed steps and tasks that carry progress stay behind as archived, so the XP never drops. */
export function keepProgress(
  old: readonly Section[],
  next: readonly Section[],
  used: { steps: Set<ID>; tasks: Set<ID> },
): Section[] {
  const oldSteps = new Map(old.flatMap((s) => s.steps.map((x) => [x.id, x] as const)));
  const nextIds = new Set(next.flatMap((s) => s.steps.map((x) => x.id)));
  const withOldTasks = (step: Step): Step => {
    const lost = (oldSteps.get(step.id)?.tasks ?? []).filter(
      (t) => used.tasks.has(t.id) && !step.tasks.some((x) => x.id === t.id),
    );
    return { ...step, tasks: [...step.tasks, ...lost.map((t) => ({ ...t, archived: true }))] };
  };
  const out = next.map((s) => ({ ...s, steps: s.steps.map(withOldTasks) }));
  old.forEach((s, i) => {
    const lost = s.steps
      .filter((x) => used.steps.has(x.id) && !nextIds.has(x.id))
      .map((x) => ({ ...x, archived: true }));
    if (!lost.length) return;
    const home = out.find((x) => x.id === s.id) ?? out[Math.min(i, out.length - 1)];
    if (home) home.steps.push(...lost);
    else out.push({ ...s, steps: lost });
  });
  return out;
}

export const STEP_KINDS: readonly StepKind[] = ['learn', 'mock', 'review'];
