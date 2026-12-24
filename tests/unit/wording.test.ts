import { expect, it } from 'vitest';
import { forStudent } from '../../src/domain/wording.ts';

it('gives a student the du version of a text and keeps the others', () => {
  const words = { open: 'Öffnet', openNeutral: 'Öffne', back: 'Zurück' };
  expect(forStudent(words)).toMatchObject({ open: 'Öffne', back: 'Zurück' });
});
