import Dexie, { type Table, type Transaction } from 'dexie';
import { currentEmoji } from '../domain/newProfile.ts';
import { liveOnly } from '../domain/progress.ts';
import type {
  Adoption,
  Earned,
  FreeDay,
  Goal,
  ID,
  LearnDay,
  Opened,
  Profile,
  ProfileData,
  Rating,
  Result,
  Subject,
  Tick,
  TodayPlan,
} from '../domain/types.ts';

/** A pack somebody opened. It belongs to the device, not to a child. */
export interface ShelfRow {
  id: ID;
  /** Checked again when read: a later version of the app reads it too. */
  pack: unknown;
  seenAt: number;
  /** One entry for each child that took something over. */
  adopted?: Adoption[];
}
export interface Rows {
  profiles: Profile;
  subjects: Subject;
  goals: Goal;
  ticks: Tick;
  ratings: Rating;
  opened: Opened;
  results: Result;
  learnDays: LearnDay;
  freeDays: FreeDay;
  earned: Earned;
  plans: TodayPlan;
  shelf: ShelfRow;
}
export type TableName = keyof Rows;
export const TABLES: readonly TableName[] = [
  'profiles',
  'subjects',
  'goals',
  'ticks',
  'ratings',
  'opened',
  'results',
  'learnDays',
  'freeDays',
  'earned',
  'plans',
  'shelf',
];
/** The tables whose rows belong to one child. */
const OF_CHILD = TABLES.filter((n) => n !== 'profiles' && n !== 'shelf');

type Key = string | [string, string];
type Row = Rows[TableName];
const keyOf = (table: TableName, row: Row): Key => {
  switch (table) {
    case 'learnDays': {
      const r = row as LearnDay;
      return [r.profileId, r.day];
    }
    case 'plans': {
      const r = row as TodayPlan;
      return [r.profileId, r.day];
    }
    case 'earned': {
      const r = row as Earned;
      return [r.profileId, r.badgeId];
    }
    default:
      return (row as { id: ID }).id;
  }
};

/** The few operations the app needs, so the same code runs on IndexedDB and in memory. */
export interface Tx {
  get<T extends TableName>(table: T, key: Key): Promise<Rows[T] | undefined>;
  all<T extends TableName>(table: T): Promise<Rows[T][]>;
  where<T extends TableName>(
    table: T,
    field: 'profileId' | 'goalId',
    value: ID,
  ): Promise<Rows[T][]>;
  /** Fails if the key exists. */
  add<T extends TableName>(table: T, rows: readonly Rows[T][]): Promise<void>;
  put<T extends TableName>(table: T, row: Rows[T]): Promise<void>;
  del<T extends TableName>(table: T, row: Rows[T]): Promise<void>;
  delWhere(table: TableName, field: 'profileId' | 'goalId', value: ID): Promise<void>;
}
export interface Store {
  readonly kind: 'indexeddb' | 'memory';
  read<T>(fn: (tx: Tx) => Promise<T>): Promise<T>;
  /** All or nothing. */
  write<T>(fn: (tx: Tx) => Promise<T>): Promise<T>;
}

/* ---------- IndexedDB ---------- */

const swapPictures = (tx: Transaction) =>
  tx
    .table<Profile>('profiles')
    .toCollection()
    .modify((p) => {
      p.emoji = currentEmoji(p.emoji);
    });

export class LernpfadDb extends Dexie {
  constructor(name = 'lernpfad') {
    super(name);
    // Every change to this schema needs a new version, an upgrade function and a test with a fixture of the old one.
    this.version(1).stores({
      profiles: 'id',
      subjects: 'id, profileId',
      goals: 'id, profileId',
      ticks: 'id, profileId, goalId',
      ratings: 'id, profileId, goalId',
      opened: 'id, profileId, goalId',
      results: 'id, profileId, goalId',
      learnDays: '[profileId+day], profileId',
      freeDays: 'id, profileId',
      earned: '[profileId+badgeId], profileId',
      plans: '[profileId+day], profileId',
    });
    // Adds Profile.year and Goal.shelvedIn. Both are optional, so the records of version 1 stay as they are.
    this.version(2).upgrade(() => {});
    // Adds Goal.weekdays, which is optional too.
    this.version(3).upgrade(() => {});
    // Goal.subjectId became optional.
    this.version(4).upgrade(() => {});
    // Adds Goal.offerDismissed, which is optional.
    this.version(5).upgrade(() => {});
    // Adds the opened packs. The new table starts empty.
    this.version(6)
      .stores({ shelf: 'id' })
      .upgrade(() => {});
    // Adds Goal.expectedWeek, which is optional.
    this.version(7).upgrade(() => {});
    // Adds ShelfRow.adopted, which is optional.
    this.version(8).upgrade(() => {});
    // Swaps the pictures the app no longer offers. Nothing else in a profile changes.
    this.version(9).upgrade(swapPictures);
    // The rainbow emoji joins them.
    this.version(10).upgrade(swapPictures);
    // Adds Profile.schoolType, which is optional.
    this.version(11).upgrade(() => {});
    // Adds Profile.intro, which is optional.
    this.version(12).upgrade(() => {});
  }
}

/** Dexie's own overloads for transaction() are too deep for TypeScript 7, so only the used one is named here. */
interface Transactor {
  tables: Table[];
  transaction(mode: 'r' | 'rw', tables: Table[], fn: () => Promise<void>): PromiseLike<void>;
}
const transact = (db: unknown, mode: 'r' | 'rw', fn: () => Promise<void>) =>
  (db as Transactor).transaction(mode, (db as Transactor).tables, fn);

export class DexieStore implements Store {
  readonly kind = 'indexeddb';
  private readonly tx: Tx;
  constructor(readonly db: LernpfadDb) {
    const tb = <T extends TableName>(name: T) => db.table<Rows[T], Key>(name);
    this.tx = {
      get: (table, key) => tb(table).get(key),
      all: (table) => tb(table).toArray(),
      where: (table, field, value) => tb(table).where(field).equals(value).toArray(),
      add: async (table, rows) => {
        await tb(table).bulkAdd([...rows]);
      },
      put: async (table, row) => {
        await tb(table).put(row);
      },
      del: (table, row) => tb(table).delete(keyOf(table, row)),
      delWhere: async (table, field, value) => {
        await tb(table).where(field).equals(value).delete();
      },
    };
  }
  private async run<T>(mode: 'r' | 'rw', fn: () => Promise<T>): Promise<T> {
    let result: T | undefined;
    await transact(this.db, mode, async () => {
      result = await fn();
    });
    return result as T;
  }
  read<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    return this.run('r', () => fn(this.tx));
  }
  write<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    return this.run('rw', () => fn(this.tx));
  }
}

/* ---------- Memory: used when the browser offers no database or it is full ---------- */

type Dump = { [T in TableName]: Map<string, Rows[T]> };
const emptyDump = (): Dump =>
  Object.fromEntries(TABLES.map((n) => [n, new Map()])) as unknown as Dump;

export class MemoryStore implements Store {
  readonly kind = 'memory';
  private data: Dump = emptyDump();
  private queue: Promise<unknown> = Promise.resolve();
  constructor(private readonly onChange: () => void = () => {}) {}

  /** Fails if the source cannot be read: an empty copy would look as if everything was deleted. */
  static async copyOf(source: Store, onChange: () => void): Promise<MemoryStore> {
    const m = new MemoryStore(onChange);
    await source.read(async (tx) => {
      for (const name of TABLES)
        for (const row of await tx.all(name))
          (m.data[name] as Map<string, Row>).set(String(keyOf(name, row)), row);
    });
    return m;
  }
  private txOn(d: Dump): Tx {
    const rows = <T extends TableName>(name: T) => d[name] as Map<string, Rows[T]>;
    const match = (row: Row, field: string, value: ID) =>
      (row as unknown as Record<string, unknown>)[field] === value;
    return {
      get: async (table, key) => rows(table).get(String(key)),
      all: async (table) => [...rows(table).values()],
      where: async (table, field, value) =>
        [...rows(table).values()].filter((r) => match(r, field, value)),
      add: async (table, list) => {
        for (const r of list) {
          const k = String(keyOf(table, r));
          if (rows(table).has(k)) throw new Error(`Key exists in ${table}`);
          rows(table).set(k, structuredClone(r));
        }
      },
      put: async (table, row) => {
        rows(table).set(String(keyOf(table, row)), structuredClone(row));
      },
      del: async (table, row) => {
        rows(table).delete(String(keyOf(table, row)));
      },
      delWhere: async (table, field, value) => {
        for (const [k, r] of rows(table)) if (match(r, field, value)) rows(table).delete(k);
      },
    };
  }
  read<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    return fn(this.txOn(this.data));
  }
  write<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    const run = this.queue.then(async () => {
      const copy = Object.fromEntries(
        TABLES.map((n) => [n, new Map<string, Row>(this.data[n])]),
      ) as unknown as Dump;
      const result = await fn(this.txOn(copy));
      this.data = copy;
      this.onChange();
      return result;
    });
    this.queue = run.catch(() => undefined); // the caller gets the failure, the next write goes on
    return run;
  }
}

/* ---------- reading a whole profile ---------- */

/** Every row, also the ones that were taken back. For backups. */
export async function loadAll(tx: Tx, profileId: ID): Promise<ProfileData | null> {
  const profile = await tx.get('profiles', profileId);
  if (!profile) return null;
  const [subjects, goals, ticks, ratings, opened, results, learnDays, freeDays, earned, plans] =
    await Promise.all([
      tx.where('subjects', 'profileId', profileId),
      tx.where('goals', 'profileId', profileId),
      tx.where('ticks', 'profileId', profileId),
      tx.where('ratings', 'profileId', profileId),
      tx.where('opened', 'profileId', profileId),
      tx.where('results', 'profileId', profileId),
      tx.where('learnDays', 'profileId', profileId),
      tx.where('freeDays', 'profileId', profileId),
      tx.where('earned', 'profileId', profileId),
      tx.where('plans', 'profileId', profileId),
    ]);
  subjects.sort((a, b) => a.order - b.order);
  goals.sort(
    (a, b) =>
      (a.date ?? '9999').localeCompare(b.date ?? '9999') ||
      a.createdAt - b.createdAt ||
      a.id.localeCompare(b.id),
  );
  return {
    profile,
    subjects,
    goals,
    ticks,
    ratings,
    opened,
    results,
    learnDays,
    freeDays,
    earned,
    plans,
  };
}
/** What the app shows and calculates with. */
export async function loadProfile(tx: Tx, profileId: ID): Promise<ProfileData | null> {
  const d = await loadAll(tx, profileId);
  return d && liveOnly(d);
}

export async function insertProfile(tx: Tx, d: ProfileData): Promise<void> {
  await tx.add('profiles', [d.profile]);
  for (const name of OF_CHILD) await tx.add(name, d[name] as never);
}

export async function removeProfile(tx: Tx, profileId: ID): Promise<void> {
  const p = await tx.get('profiles', profileId);
  if (p) await tx.del('profiles', p);
  for (const name of OF_CHILD) await tx.delWhere(name, 'profileId', profileId);
}
