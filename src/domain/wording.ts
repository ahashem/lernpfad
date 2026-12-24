/** The words for a student: each `…Neutral` entry takes the place of the one for parents. */
export function forStudent<T extends object>(words: T): T {
  const own = Object.entries(words).flatMap(([key, value]: [string, unknown]) =>
    key.endsWith('Neutral') ? [[key.slice(0, -'Neutral'.length), value] as const] : [],
  );
  return { ...words, ...Object.fromEntries<unknown>(own) };
}
