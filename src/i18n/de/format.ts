const long = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: 'numeric', month: 'long' });
const dayAndMonth = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long' });
const weekday = new Intl.DateTimeFormat('de-DE', { weekday: 'short' });
const weekdayFull = new Intl.DateTimeFormat('de-DE', { weekday: 'long' });
const short = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

export const count = (n: number, one: string, many: string): string =>
  `${n} ${n === 1 ? one : many}`;
export const dayMonth = (d: Date): string => dayAndMonth.format(d);
export const longDate = (d: Date): string => long.format(d);
export const weekdayShort = (d: Date): string => weekday.format(d);
export const weekdayLong = (d: Date): string => weekdayFull.format(d);
export const shortDate = (d: Date): string => short.format(d);
