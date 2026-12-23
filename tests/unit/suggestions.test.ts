import { expect, it, vi } from 'vitest';
import { suggestionsFor } from '../../src/domain/suggestions.ts';

it('suggests topics only when switched on, for Klasse 5 in Berlin or Brandenburg', () => {
  const found = (grade: number, region: string) => !!suggestionsFor({ grade, region }, 'ma');
  expect(found(5, 'DE-BB')).toBe(false);
  vi.stubEnv('LERNPFAD_PACKS', 'on');
  expect([found(5, 'DE-BB'), found(6, 'DE-BB'), found(5, 'DE-BY')]).toEqual([true, false, false]);
});
