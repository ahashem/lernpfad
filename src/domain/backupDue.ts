import type { ProfileData } from './types.ts';

export const BACKUP_AFTER_DAYS = 14,
  BACKUP_AFTER_RECORDS = 20;
/** Two weeks since the last backup, or since the start, and at least 20 new records. */
export function backupDue(d: ProfileData, now: number): boolean {
  const since = d.profile.lastBackupAt ?? d.profile.createdAt;
  const fresh = [...d.ticks, ...d.ratings, ...d.results].filter(
    (r) => r.at > (d.profile.lastBackupAt ?? 0),
  ).length;
  return now - since >= BACKUP_AFTER_DAYS * 86_400_000 && fresh >= BACKUP_AFTER_RECORDS;
}
