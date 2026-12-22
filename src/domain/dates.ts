import type { Day, DayRange } from './types.ts';

const pad = (n: number, w = 2) => String(n).padStart(w, '0');

/** Local calendar day. Never uses toISOString(), which would shift the day around midnight. */
export const toDay = (d: Date): Day =>
  `${pad(d.getFullYear(), 4)}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const parts = (day: Day): [number, number, number] => {
  const [y, m, d] = day.split('-').map(Number);
  return [y ?? 0, m ?? 1, d ?? 1];
};

/** Midday, so a clock change can never move it to another day. */
export const fromDay = (day: Day): Date => {
  const [y, m, d] = parts(day);
  return new Date(y, m - 1, d, 12);
};

export const isDay = (s: unknown): s is Day =>
  typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && toDay(fromDay(s)) === s;

/** For days that people type: "27" in a date field arrives as the year 0027. */
export const isTypedDay = (s: unknown): s is Day => isDay(s) && s.startsWith('20');

export const addDays = (day: Day, n: number): Day => {
  const [y, m, d] = parts(day);
  return toDay(new Date(y, m - 1, d + n, 12));
};

/** Whole days from a to b, independent of clock changes. */
export const diffDays = (a: Day, b: Day): number => {
  const [ay, am, ad] = parts(a);
  const [by, bm, bd] = parts(b);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
};

/** 0 = Monday … 6 = Sunday */
export const weekday = (day: Day): number => (fromDay(day).getDay() + 6) % 7;
export const isSunday = (day: Day): boolean => weekday(day) === 6;
export const mondayOf = (day: Day): Day => addDays(day, -weekday(day));

export const inRange = (day: Day, r: DayRange): boolean => day >= r.from && day <= r.to;

const FIRST_MONTH = 8;
/** School years run from 1 August to 31 July: '2026-27'. */
export const schoolYearOf = (day: Day): string => {
  const [y, m] = parts(day);
  const start = m >= FIRST_MONTH ? y : y - 1;
  return `${start}-${pad((start + 1) % 100)}`;
};

export const firstDayOf = (schoolYear: string): Day =>
  `${schoolYear.slice(0, 4)}-${pad(FIRST_MONTH)}-01`;

export const makeIsFree =
  (ranges: readonly DayRange[]) =>
  (day: Day): boolean =>
    isSunday(day) || ranges.some((r) => inRange(day, r));
