import { checkFile } from '../db/pack.ts';
import type { Pack } from '../db/packSchema.ts';
import { APP_NAME } from '../i18n/appName.ts';
import { fileSafe, saveFile } from './hooks.ts';

export async function savePack(pack: Pack): Promise<boolean> {
  checkFile(pack);
  return saveFile(`${fileSafe(pack.title)}.${APP_NAME.toLowerCase()}.json`, pack);
}
