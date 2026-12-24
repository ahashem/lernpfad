import { DEFAULT_ICON, freeSwatch, subjectPreset, type SubjectKey } from '../config/subjects.ts';
import type { ID, Subject } from '../domain/types.ts';
import { t } from '../i18n/index.ts';
import { write } from './index.ts';
import { newId } from './newId.ts';
import { LIMITS } from './schema.ts';
import { SaveError } from './files.ts';

export function makeSubject(
  profileId: ID,
  source: SubjectKey | { name: string },
  existing: readonly Subject[],
  core = false,
): Subject {
  const taken = existing.filter((s) => !s.archived).map((s) => s.color);
  const order = existing.reduce((a, s) => Math.max(a, s.order + 1), 0);
  const base = { id: newId(), profileId, core, order, archived: false, books: [] };
  if (typeof source === 'string') {
    const p = subjectPreset(source)!;
    const [name, short] = t.subject[source];
    return { ...base, key: source, name, short, color: freeSwatch(p.color, taken), icon: p.icon };
  }
  const name = source.name.trim();
  return {
    ...base,
    key: `x-${base.id.slice(0, 8)}`,
    name,
    short: name.slice(0, 7),
    color: freeSwatch('slate', taken),
    icon: DEFAULT_ICON,
  };
}

export const addSubject = (s: Subject): Promise<void> =>
  write(async (tx) => {
    const all = await tx.where('subjects', 'profileId', s.profileId);
    if (all.length >= LIMITS.subjects) throw new SaveError('subjects');
    await tx.put('subjects', s);
  });
/**
 * Changes only what was touched, on top of what is stored now. The screen may still show the old row:
 * on a touch screen, a tap saves the field it leaves and clicks before the page is drawn again.
 */
export const changeSubject = (id: ID, change: (s: Subject) => Partial<Subject>): Promise<void> =>
  write(async (tx) => {
    const s = await tx.get('subjects', id);
    if (!s) return;
    const next = { ...s, ...change(s) };
    if (next.books.length > Math.max(LIMITS.books, s.books.length)) throw new SaveError('books');
    await tx.put('subjects', next);
  });
export const moveSubject = (profileId: ID, id: ID, by: -1 | 1): Promise<void> =>
  write(async (tx) => {
    const list = (await tx.where('subjects', 'profileId', profileId))
      .filter((s) => !s.archived)
      .sort((a, b) => a.order - b.order);
    const i = list.findIndex((s) => s.id === id),
      a = list[i],
      b = list[i + by];
    if (!a || !b) return;
    list[i] = b;
    list[i + by] = a;
    for (const [order, s] of list.entries())
      if (s.order !== order) await tx.put('subjects', { ...s, order });
  });
