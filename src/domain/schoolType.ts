import type { Profile, SchoolType } from './types.ts';

/** Up to this grade every child is at a Grundschule, so nobody is asked. */
const ALL_PRIMARY = 4;
/** Berlin and Brandenburg keep children at the Grundschule longer. */
const LONG_PRIMARY = { last: 6, regions: ['DE-BE', 'DE-BB'] };

/** The school types to choose from. None where there is nothing to choose. */
export function schoolTypes({ grade, region }: Pick<Profile, 'grade' | 'region'>): SchoolType[] {
  if (grade <= ALL_PRIMARY) return [];
  // Without a state it may be one of the two.
  const primary = grade <= LONG_PRIMARY.last && (!region || LONG_PRIMARY.regions.includes(region));
  return [...(primary ? (['grundschule'] as const) : []), 'gymnasium', 'other'];
}

/** The school type that topics have to fit. Without an answer: Gymnasium, as before it was asked. */
export const schoolTypeOf = ({
  grade,
  schoolType = 'gymnasium',
}: Pick<Profile, 'grade' | 'schoolType'>): SchoolType =>
  grade <= ALL_PRIMARY ? 'grundschule' : schoolType;
