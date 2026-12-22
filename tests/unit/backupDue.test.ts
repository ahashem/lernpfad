import { expect, it } from 'vitest';
import { backupDue } from '../../src/domain/backupDue.ts';
import { at, data, tick } from './fixtures.ts';

it('asks for a backup sooner where the browser may delete the data', () => {
  const d = data({ ticks: Array.from({ length: 5 }, () => tick('g', 's', 't')) });
  d.profile.createdAt = at('2026-12-19');
  expect(backupDue(d, '2026-12-22', true)).toBe(true);
  expect(backupDue(d, '2026-12-22', false)).toBe(false);
});
