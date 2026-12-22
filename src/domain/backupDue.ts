import { diffDays, toDay } from './dates.ts';
import type { Day, ProfileData } from './types.ts';

const BACKUP_AFTER_DAYS = 14,
  BACKUP_AFTER_RECORDS = 20;
/** Two weeks since the last backup, or since the start, and at least 20 new records. */
export function backupDue(d: ProfileData, today: Day): boolean {
  const since = d.profile.lastBackupAt ?? d.profile.createdAt;
  const fresh = [...d.ticks, ...d.ratings, ...d.results].filter(
    (r) => r.at > (d.profile.lastBackupAt ?? 0),
  ).length;
  return (
    diffDays(toDay(new Date(since)), today) >= BACKUP_AFTER_DAYS && fresh >= BACKUP_AFTER_RECORDS
  );
}
