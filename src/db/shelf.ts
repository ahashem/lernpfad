import { read, useShelf, writeQuietly } from './index.ts';
import { newId } from './newId.ts';
import { checkPack } from './pack.ts';
import type { Pack } from './packSchema.ts';
import { LIMITS } from './schema.ts';
import type { ID } from '../domain/types.ts';
import type { ShelfRow } from './store.ts';

/** More than this and the oldest goes. */
const KEPT = 30;

/** The same content gets a new time and no second entry. Returns the ID of the entry. */
export async function keepPack(pack: Pack): Promise<ID> {
  const content = JSON.stringify(pack);
  let id = '';
  await writeQuietly(async (tx) => {
    const rows = await tx.all('shelf');
    const same = rows.find((r) => JSON.stringify(r.pack) === content);
    id = same?.id ?? newId();
    await tx.put('shelf', { id, pack, seenAt: Date.now() });
    const others = rows.filter((r) => r !== same).sort((a, b) => b.seenAt - a.seenAt);
    for (const old of others.slice(KEPT - 1)) await tx.del('shelf', old);
  });
  return id;
}

export const removePack = (row: ShelfRow): Promise<void> =>
  writeQuietly((tx) => tx.del('shelf', row));

/** null if the entry is gone. Fails like a link does if this version cannot read it. */
export async function keptPack(id: ID): Promise<Pack | null> {
  const row = await read((tx) => tx.get('shelf', id));
  return row ? checkPack(row.pack) : null;
}

export interface Kept {
  row: ShelfRow;
  /** Missing: this version cannot read the pack. It can only be removed. */
  pack?: Pack;
  title: string;
}
function entry(row: ShelfRow): Kept {
  try {
    const pack = checkPack(row.pack);
    return { row, pack, title: pack.title };
  } catch {
    // Nothing is lost: the row stays, and its title is all that is shown of it.
    const { title } = (row.pack ?? {}) as { title?: unknown };
    return { row, title: typeof title === 'string' ? title.slice(0, LIMITS.text) : '' };
  }
}
/** Newest first. undefined while loading. */
export const useKeptPacks = (): Kept[] | undefined => useShelf()?.map(entry);
