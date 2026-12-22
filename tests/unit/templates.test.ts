import { expect, it } from 'vitest';
import { templateSections } from '../../src/config/templates.ts';
import { badgesNow } from '../../src/domain/badges.ts';
import { buildProgress } from '../../src/domain/progress.ts';
import { ctx, data, goal, id, tick } from './fixtures.ts';

it.each([
  ['exam', true],
  ['vocab', false],
  ['test', false],
] as const)('the finished %s template earns a mock exam badge: %s', (type, earned) => {
  const g = goal('g', templateSections(type, id), { type });
  const ticks = g.sections.flatMap((s) => s.steps.map((x) => tick('g', x.id, x.tasks[0]!.id)));
  const d = data({ goals: [g], ticks });
  expect(badgesNow(d, buildProgress(d), ctx()).has('mock-1')).toBe(earned);
});
