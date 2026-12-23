import { read, useShelf, writeQuietly } from './index.ts';
import { newId } from './newId.ts';
import { checkPack } from './pack.ts';
import type { Pack } from './packSchema.ts';
import { LIMITS } from './schema.ts';
import type { Adoption, ID } from '../domain/types.ts';
import type { ShelfRow, Tx } from './store.ts';

/** More than this and the oldest goes. */
const KEPT = 30;

/** The entry with this content, also one that an older version of the app kept. */
function rowOf(rows: ShelfRow[], pack: Pack): ShelfRow | undefined {
  const content = JSON.stringify(pack);
  return rows.find((r) => {
    const read = entry(r).pack;
    return read && JSON.stringify(read) === content;
  });
}

const taken = (r: ShelfRow): number => (r.adopted?.length ? 1 : 0);

/** The same content gets a new time and no second entry. Packs that were only viewed leave first. Returns the ID of the entry. */
export async function keepPack(pack: Pack): Promise<ID> {
  let id = '';
  await writeQuietly(async (tx) => {
    const rows = await tx.all('shelf');
    const same = rowOf(rows, pack);
    id = same?.id ?? newId();
    await tx.put('shelf', { ...same, id, pack, seenAt: Date.now() });
    const others = rows
      .filter((r) => r !== same)
      .sort((a, b) => taken(b) - taken(a) || b.seenAt - a.seenAt);
    for (const old of others.slice(KEPT - 1)) await tx.del('shelf', old);
  });
  return id;
}

/** Writes down what a child took over, in the transaction that made it. Without an entry nothing happens. */
export async function noteAdoption(tx: Tx, pack: Pack, next: Adoption): Promise<void> {
  const row = rowOf(await tx.all('shelf'), pack);
  if (!row) return;
  const all = row.adopted ?? [],
    old = all.find((a) => a.profileId === next.profileId);
  const merged: Adoption = old
    ? {
        ...next,
        goals: [...old.goals, ...next.goals],
        added: [...old.added, ...next.added],
        revived: [...old.revived, ...next.revived],
      }
    : next;
  await tx.put('shelf', { ...row, adopted: [...all.filter((a) => a !== old), merged] });
}

/** Takes one child off an entry. */
export const dropAdoption = (tx: Tx, row: ShelfRow, profileId: ID): Promise<void> =>
  tx.put('shelf', { ...row, adopted: row.adopted!.filter((a) => a.profileId !== profileId) });

/** For a child that is deleted. */
export async function forgetChild(tx: Tx, profileId: ID): Promise<void> {
  for (const row of await tx.all('shelf'))
    if (row.adopted?.some((a) => a.profileId === profileId)) await dropAdoption(tx, row, profileId);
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
