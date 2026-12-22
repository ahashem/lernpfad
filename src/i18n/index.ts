import { child } from './de/child.ts';
import { parent } from './de/parent.ts';
export { pasteWords } from './de/paste.ts';

export const t = { ...child, ...parent };
