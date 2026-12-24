type Kind<V> = V extends string ? string : V extends readonly string[] ? readonly string[] : V;

/** A section in which each `…Neutral` entry can stand where the one for parents does. */
export type Voiced<T> = {
  [K in keyof T]: K extends `${infer Base}Neutral`
    ? Base extends keyof T
      ? Kind<T[Base]>
      : never
    : unknown;
};

/** The words for a student: each `…Neutral` entry takes the place of the one for parents. */
export function forStudent<T extends Voiced<T>>(words: T): T {
  const own = Object.entries(words).flatMap(([key, value]: [string, unknown]) =>
    key.endsWith('Neutral') ? [[key.slice(0, -'Neutral'.length), value] as const] : [],
  );
  return { ...words, ...Object.fromEntries<unknown>(own) };
}
