import { describe, expect, it } from 'vitest';
import {
  addDays,
  diffDays,
  isDay,
  makeIsFree,
  mondayOf,
  schoolYearOf,
  toDay,
  weekday,
} from '../../src/domain/dates.ts';

describe('dates in local time', () => {
  it('keeps the local day around midnight', () => {
    expect(toDay(new Date(2026, 11, 22, 23, 59, 59))).toBe('2026-12-22');
    expect(toDay(new Date(2026, 11, 23, 0, 0, 1))).toBe('2026-12-23');
  });
  it('survives clock changes', () => {
    expect(process.env.TZ).toBe('Europe/Berlin');
    expect(addDays('2026-10-24', 1)).toBe('2026-10-25');
    expect(addDays('2026-10-25', 1)).toBe('2026-10-26');
    expect(addDays('2027-03-28', 1)).toBe('2027-03-29');
    expect(diffDays('2026-10-24', '2026-10-26')).toBe(2);
    expect(diffDays('2027-03-27', '2027-03-29')).toBe(2);
    expect(toDay(new Date(2026, 9, 25, 2, 30))).toBe('2026-10-25');
  });
  it('crosses the turn of the year and leap days', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(mondayOf('2027-01-01')).toBe('2026-12-28');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(diffDays('2026-12-22', '2027-12-22')).toBe(365);
  });
  it('knows weekdays, school years and free days', () => {
    expect(weekday('2026-12-21')).toBe(0);
    expect(weekday('2026-12-27')).toBe(6);
    expect(schoolYearOf('2027-07-31')).toBe('2026-27');
    expect(schoolYearOf('2027-08-01')).toBe('2027-28');
    expect(schoolYearOf('2099-09-01')).toBe('2099-00');
    const free = makeIsFree([{ from: '2026-12-23', to: '2026-12-24' }]);
    expect(
      ['2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-27'].map(free),
    ).toEqual([false, true, true, false, true]);
  });
  it('rejects impossible days', () =>
    expect(['2026-02-30', '2026-2-3', 'x', 5, '2026-12-22'].map(isDay)).toEqual([
      false,
      false,
      false,
      false,
      true,
    ]));
});
