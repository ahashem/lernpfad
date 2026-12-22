import { useLiveQuery } from 'dexie-react-hooks';
import { useSyncExternalStore } from 'react';
import type { ID, Profile, ProfileData } from '../domain/types.ts';
import { levelInfo, xpOf } from '../domain/xp.ts';
import { DexieStore, LernpfadDb, loadProfile, MemoryStore, type Store, type Tx } from './store.ts';

let store: Store = new MemoryStore();
let version = 0;
const listeners = new Set<() => void>();
const bump = () => {
  version++;
  for (const l of listeners) l();
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export async function openStore(): Promise<void> {
  try {
    const db = new LernpfadDb();
    await db.open();
    store = new DexieStore(db);
  } catch {
    store = new MemoryStore(bump);
  }
  bump();
}

const STORAGE_FAILURES = /Quota|DatabaseClosed|InvalidState|UnknownError|MissingAPI|OpenFailed/;
const isStorageFailure = (e: unknown): boolean => {
  const names = [e, (e as { inner?: unknown })?.inner].map(
    (x) => (x as { name?: string })?.name ?? '',
  );
  return names.some((x) => STORAGE_FAILURES.test(x));
};

export async function write<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  try {
    const result = await store.write(fn);
    // eslint-disable-next-line no-restricted-syntax -- nothing is lost: without it the browser may only clear old data sooner
    void requestPersistence();
    return result;
  } catch (e) {
    if (store.kind === 'memory' || !isStorageFailure(e)) throw e;
    // The database is full or gone: keep going in memory and say so in the permanent bar.
    store = await MemoryStore.copyOf(store, bump);
    bump();
    return store.write(fn);
  }
}
export const read = <T>(fn: (tx: Tx) => Promise<T>): Promise<T> => store.read(fn);

/* ---------- persistence ---------- */

let asked = false;
/** Runs after the first change of a visit. Some browsers ask the user, others decide silently. */
async function requestPersistence(): Promise<void> {
  if (asked || store.kind === 'memory') return;
  asked = true;
  await persist();
}
export async function persist(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
export async function isPersisted(): Promise<boolean> {
  try {
    return (await navigator.storage?.persisted?.()) ?? false;
  } catch {
    return false;
  }
}

/* ---------- hooks: every read goes through useLiveQuery ---------- */

const useStoreVersion = (): number => useSyncExternalStore(subscribe, () => version);
export const useStoreKind = (): Store['kind'] => useSyncExternalStore(subscribe, () => store.kind);

export function useProfiles(): Profile[] | undefined {
  const v = useStoreVersion();
  return useLiveQuery(
    () =>
      store.read(async (tx) =>
        (await tx.all('profiles')).sort((a, b) => a.createdAt - b.createdAt),
      ),
    [v],
  );
}
/** undefined while loading, null if there is no such profile */
export function useProfileData(id: ID | null): ProfileData | null | undefined {
  const v = useStoreVersion();
  const data = useLiveQuery(
    async () => (id ? store.read((tx) => loadProfile(tx, id)) : null),
    [id, v],
  );
  return data && data.profile.id !== id ? undefined : data;
}
/** The level of every profile, for the profile switcher. */
export function useLevels(): Record<ID, number> | undefined {
  const v = useStoreVersion();
  return useLiveQuery(
    () =>
      // Read side by side: Dexie loses the transaction when a live query awaits one profile after another.
      store.read(async (tx) => {
        const all = await Promise.all((await tx.all('profiles')).map((p) => loadProfile(tx, p.id)));
        return Object.fromEntries(
          all.flatMap((d) => (d ? [[d.profile.id, levelInfo(xpOf(d)).level]] : [])),
        );
      }),
    [v],
  );
}
