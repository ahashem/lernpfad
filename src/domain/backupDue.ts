import { diffDays, toDay } from './dates.ts';
import type { Day, ProfileData } from './types.ts';

const USUAL = { days: 14, records: 20 },
  // Where the browser may delete the data after seven days, remind well before that.
  AT_RISK = { days: 3, records: 5 };
/** Enough days since the last backup, or since the start, and enough new records. */
export function backupDue(d: ProfileData, today: Day, atRisk: boolean): boolean {
  const { days, records } = atRisk ? AT_RISK : USUAL;
  const since = d.profile.lastBackupAt ?? d.profile.createdAt;
  const fresh = [...d.ticks, ...d.ratings, ...d.results].filter(
    (r) => r.at > (d.profile.lastBackupAt ?? 0),
  ).length;
  return diffDays(toDay(new Date(since)), today) >= days && fresh >= records;
}
