import { exportBackup } from '../db/backup.ts';
import { updateProfile } from '../db/profiles.ts';
import { toDay } from '../domain/dates.ts';
import type { Profile } from '../domain/types.ts';
import { APP_NAME } from '../i18n/appName.ts';
import { fileSafe, saveFile } from './hooks.ts';

export async function saveBackup(list: readonly Profile[], name: string): Promise<void> {
  const now = new Date(),
    file = await exportBackup(list.map((p) => p.id));
  if (!(await saveFile(`${APP_NAME.toLowerCase()}-${fileSafe(name)}-${toDay(now)}.json`, file)))
    return;
  for (const p of list) await updateProfile(p.id, { lastBackupAt: now.getTime() });
}
