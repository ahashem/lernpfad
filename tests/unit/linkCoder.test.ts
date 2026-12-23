import { expect, it } from 'vitest';
import { compress, expand } from '../../src/db/linkCoder.ts';

const primer = new TextEncoder().encode('Klassenarbeit');
const bytes = new TextEncoder().encode('Klassenarbeit '.repeat(20));

it('gives back what was compressed', () => {
  expect(expand(compress(bytes, primer), primer, bytes.length)).toEqual(bytes);
});
it('stops at the cap, however much a few bytes stand for', () => {
  expect(expand(compress(bytes, primer), primer, 100)).toBeNull();
});
