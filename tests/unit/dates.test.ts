import { expect, it } from 'vitest';
import { addDays, diffDays, isDay, makeIsFree, mondayOf, toDay } from '../../src/domain/dates.ts';

it('keeps the local day around midnight and in the hour that happens twice', () => {
  expect(process.env.TZ).toBe('Europe/Berlin');
  expect(toDay(new Date(2026, 11, 22, 23, 59, 59))).toBe('2026-12-22');
  expect(toDay(new Date(2026, 11, 23, 0, 0, 1))).toBe('2026-12-23');
  expect(toDay(new Date(2026, 9, 25, 2, 30))).toBe('2026-10-25');
});
it.each([
  ['the clock change in autumn', '2026-10-25', '2026-10-26'],
  ['the clock change in spring', '2027-03-28', '2027-03-29'],
  ['the turn of the year', '2026-12-31', '2027-01-01'],
  ['a leap day', '2028-02-28', '2028-02-29'],
])('counts one day across %s', (_, from, to) => {
  expect(addDays(from, 1)).toBe(to);
  expect(diffDays(from, to)).toBe(1);
});
it('keeps one week together across the turn of the year', () =>
  expect(mondayOf('2027-01-01')).toBe('2026-12-28'));
it('knows Sundays and free ranges', () => {
  const free = makeIsFree([{ from: '2026-12-23', to: '2026-12-24' }]);
  const days = ['2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-27'];
  expect(days.filter(free)).toEqual(['2026-12-23', '2026-12-24', '2026-12-27']);
});
it('rejects impossible days', () =>
  expect(['2026-02-30', '2026-2-3', 'x', 5, '2026-12-22'].filter(isDay)).toEqual(['2026-12-22']));
