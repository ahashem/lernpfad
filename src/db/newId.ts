import type { ID } from '../domain/types.ts';

export const newId = (): ID => crypto.randomUUID();
