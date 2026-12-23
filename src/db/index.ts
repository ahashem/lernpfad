import { useLiveQuery } from 'dexie-react-hooks';
import { useSyncExternalStore } from 'react';
import type { ID, Profile, ProfileData } from '../domain/types.ts';
import { levelInfo, xpOf } from '../domain/xp.ts';
import {
  DexieStore,
  LernpfadDb,
  loadProfile,
  MemoryStore,
  type ShelfRow,
  type Store,
  type Tx,
} from './store.ts';

let store: Store = new MemoryStore();
/** There is data, but it cannot be read. The page must say so instead of looking empty. */
let lost = false;
let version = 0;
const listeners = new Set<() => void>();
const notify = () => {
  for (const l of listeners) l();
};
const bump = () => {
  version++;
  notify();
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

const connect = async (): Promise<Store> => {
  const db = new LernpfadDb();
  await db.open();
  return new DexieStore(db);
};

/** Without a database the app runs in memory, unless a child was here before: then its data must be somewhere. */
export async function openStore(hadChild: boolean): Promise<void> {
  try {
    store = await connect();
  } catch (e) {
    store = new MemoryStore(bump);
    lost = hadChild && !hasCause(e, /MissingAPI/);
  }
  bump();
}

/** Dexie wraps the browser's error, and bulk writes list one error per row. */
function hasCause(e: unknown, name: RegExp): boolean {
  const x = e as { name?: string; inner?: unknown; failures?: unknown[] } | undefined;
  return (
    name.test(x?.name ?? '') ||
    [x?.inner, ...(x?.failures ?? [])].some((c) => c && hasCause(c, name))
  );
}

let replacing: Promise<void> | null = null;
/** Writes that fail together share one replacement. With a copy each, all but the last would be lost. */
function replace(failed: Store, reopen: boolean): Promise<void> {
  if (store !== failed) return Promise.resolve();
  const copy = () => MemoryStore.copyOf(failed, bump);
  replacing ??= (reopen ? connect().catch(copy) : copy())
    .then(
      (next) => {
        store = next;
        bump();
      },
      (e: unknown) => {
        lost = true;
        notify();
        throw e;
      },
    )
    .finally(() => {
      replacing = null;
    });
  return replacing;
}

const FULL = /Quota/;
const STORAGE_FAILURES = /Quota|DatabaseClosed|InvalidState|UnknownError|MissingAPI|OpenFailed/;

/** A lost connection is opened again once. After that, and on a full disk, the app goes on in memory and says so. */
async function recover(failed: Store, e: unknown, first: boolean): Promise<void> {
  if (failed.kind === 'memory' || !hasCause(e, STORAGE_FAILURES)) throw e;
  await replace(failed, first && !hasCause(e, FULL));
}
async function onStore<T>(run: (s: Store) => Promise<T>): Promise<T> {
  for (let first = true; ; first = false) {
    await replacing;
    const used = store;
    try {
      return await run(used);
    } catch (e) {
      await recover(used, e, first);
    }
  }
}
export const read = <T>(fn: (tx: Tx) => Promise<T>): Promise<T> => onStore((s) => s.read(fn));
/** For what the app keeps on its own: it must not make the browser ask for lasting storage. */
export const writeQuietly = <T>(fn: (tx: Tx) => Promise<T>): Promise<T> =>
  onStore((s) => s.write(fn));
export async function write<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  const result = await writeQuietly(fn);
  // eslint-disable-next-line no-restricted-syntax -- nothing is lost: without it the browser may only clear old data sooner
  void requestPersistence();
  return result;
}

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

/** The first try goes straight to the store: Dexie loses track of a live query that awaits anything else before. */
const live = <T>(fn: (tx: Tx) => Promise<T>): Promise<T> => {
  const used = store;
  return used.read(fn).catch(async (e: unknown) => {
    await recover(used, e, true);
    return read(fn);
  });
};

const useStoreVersion = (): number => useSyncExternalStore(subscribe, () => version);
export const useStoreKind = (): Store['kind'] | 'lost' =>
  useSyncExternalStore(subscribe, () => (lost ? 'lost' : store.kind));

export function useProfiles(): Profile[] | undefined {
  const v = useStoreVersion();
  return useLiveQuery(
    () => live(async (tx) => (await tx.all('profiles')).sort((a, b) => a.createdAt - b.createdAt)),
    [v],
  );
}
/** The opened packs, newest first. */
export function useShelf(): ShelfRow[] | undefined {
  const v = useStoreVersion();
  return useLiveQuery(
    () => live(async (tx) => (await tx.all('shelf')).sort((a, b) => b.seenAt - a.seenAt)),
    [v],
  );
}
/** undefined while loading, null if there is no such profile */
export function useProfileData(id: ID | null): ProfileData | null | undefined {
  const v = useStoreVersion();
  const data = useLiveQuery(async () => (id ? live((tx) => loadProfile(tx, id)) : null), [id, v]);
  return data && data.profile.id !== id ? undefined : data;
}
/** The level of every profile, for the profile switcher. */
export function useLevels(): Record<ID, number> | undefined {
  const v = useStoreVersion();
  return useLiveQuery(
    () =>
      // Read side by side: Dexie loses the transaction when a live query awaits one profile after another.
      live(async (tx) => {
        const all = await Promise.all((await tx.all('profiles')).map((p) => loadProfile(tx, p.id)));
        return Object.fromEntries(
          all.flatMap((d) => (d ? [[d.profile.id, levelInfo(xpOf(d)).level]] : [])),
        );
      }),
    [v],
  );
}
