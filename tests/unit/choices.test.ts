import { expect, it } from 'vitest';
import { checkPack } from '../../src/db/pack.ts';
import { choicesOf } from '../../src/ui/Share/choices.ts';
import { data } from './fixtures.ts';

it('lets a test be taken in a full week, even if the pack gives it a number of days', () => {
  const pack = checkPack({
    format: 'tagesetappe-pack',
    version: 1,
    title: 'T',
    subjects: [{ goals: [{ type: 'exam', title: 'T', perWeek: 2 }] }],
  });
  const full = data({ goals: [] });
  full.profile.tasksByWeekday = [0, 0, 0, 0, 0, 0, 0];
  const ticks = { off: new Set<string>(), picked: {}, start: '2026-08-24', targets: [undefined] };
  const [row] = choicesOf(pack, full, ticks, { today: '2026-08-24', perDay: 2, already: '' });
  expect(row!.taken).toBe(true);
});
