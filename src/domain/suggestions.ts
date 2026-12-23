import { packsOn } from '../config/flags.ts';
import { PACKS } from '../i18n/de/packs.ts';
import type { Profile, Suggestions } from './types.ts';

/** Suggested topics for one subject, or nothing where no pack fits this child. */
export function suggestionsFor(
  { grade, region }: Pick<Profile, 'grade' | 'region'>,
  subject: string,
): Suggestions | undefined {
  // The packs are made from plans of Gymnasium Klasse 5 in these two states only.
  if (!packsOn() || grade !== 5 || (region !== 'DE-BE' && region !== 'DE-BB')) return;
  return PACKS.get(subject);
}
