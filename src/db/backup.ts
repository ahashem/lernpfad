import type { ID, ProfileData } from '../domain/types.ts';
import { newId } from './newId.ts';
import { read, write } from './index.ts';
import { envelope, FileError, readJson, fileText, SaveError } from './files.ts';
import { checkData, LIMITS } from './schema.ts';
import { insertProfile, loadAll, removeProfile } from './store.ts';

export const BACKUP_FORMAT = 'lernpfad-backup';
/** Every new saved field raises this: an older app then says "newer" instead of dropping the field. */
export const BACKUP_VERSION = 3;
export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: number;
  profiles: ProfileData[];
}

export async function exportBackup(ids: readonly ID[]): Promise<Backup> {
  const profiles = await read(async (tx) => {
    const out: ProfileData[] = [];
    for (const id of ids) {
      const d = await loadAll(tx, id);
      if (d) out.push(d);
    }
    return out;
  });
  const backup: Backup = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: Date.now(),
    profiles,
  };
  // A family finds out that a file does not load when it needs it. So it is read back first.
  await readBackup(new Blob([fileText(backup)])).catch(() => {
    throw new SaveError('backup');
  });
  return backup;
}

export async function readBackup(file: Blob): Promise<ProfileData[]> {
  const o = envelope(await readJson(file, LIMITS.backupBytes), BACKUP_FORMAT, BACKUP_VERSION);
  if (!Array.isArray(o.profiles) || o.profiles.length > LIMITS.profiles)
    throw new FileError('broken');
  const list = o.profiles.map(checkData);
  if (new Set(list.map((d) => d.profile.id)).size !== list.length) throw new FileError('broken');
  return list;
}

/** A copy gets new IDs for everything that is stored under its own key. */
export function copyWithNewIds(d: ProfileData): ProfileData {
  const pid = newId();
  const subjects = new Map(d.subjects.map((s) => [s.id, newId()])),
    goals = new Map(d.goals.map((g) => [g.id, newId()]));
  const { year } = d.profile,
    before = year?.before;
  const known = (ids: ID[]) => ids.flatMap((s) => subjects.get(s) ?? []);
  const own = <T extends { goalId: ID }>(rows: T[]) =>
    rows.map((r) => ({ ...r, id: newId(), profileId: pid, goalId: goals.get(r.goalId)! }));
  return {
    profile: {
      ...d.profile,
      id: pid,
      ...(year && before
        ? {
            year: {
              ...year,
              before: {
                ...before,
                archived: known(before.archived),
                revived: known(before.revived),
                added: known(before.added),
              },
            },
          }
        : {}),
    },
    subjects: d.subjects.map((s) => ({ ...s, id: subjects.get(s.id)!, profileId: pid })),
    goals: d.goals.map((g) => ({
      ...g,
      id: goals.get(g.id)!,
      ...(g.subjectId ? { subjectId: subjects.get(g.subjectId)! } : {}),
      profileId: pid,
    })),
    ticks: own(d.ticks),
    ratings: own(d.ratings),
    opened: own(d.opened),
    results: own(d.results),
    freeDays: d.freeDays.map((f) => ({ ...f, id: newId(), profileId: pid })),
    learnDays: d.learnDays.map((l) => ({ ...l, profileId: pid })),
    earned: d.earned.map((e) => ({ ...e, profileId: pid })),
    plans: d.plans.map((p) => ({
      ...p,
      profileId: pid,
      items: p.items.flatMap((i) => {
        const goalId = goals.get(i.goalId);
        return goalId ? [{ ...i, goalId }] : [];
      }),
    })),
  };
}

export type RestoreChoice = 'add' | 'replace' | 'copy' | 'skip';
/** One transaction: either everything is restored or nothing changes. Returns the restored profile IDs. */
export async function restoreBackup(
  list: readonly ProfileData[],
  choice: (id: ID) => RestoreChoice,
): Promise<ID[]> {
  const rows = list.flatMap((d) => {
    const c = choice(d.profile.id);
    return c === 'skip' ? [] : [{ c, d: c === 'copy' ? copyWithNewIds(d) : d }];
  });
  await write(async (tx) => {
    for (const { c, d } of rows) {
      if (c === 'replace') await removeProfile(tx, d.profile.id);
      await insertProfile(tx, d); // fails, and undoes everything, if any key already exists
    }
  });
  return rows.map((r) => r.d.profile.id);
}
