import { child } from './de/child.ts';
import { parent } from './de/parent.ts';

export const t = { ...child, ...parent };
