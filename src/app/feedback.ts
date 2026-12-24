import { useSyncExternalStore } from 'react';
import { GoalError } from '../db/goalCheck.ts';
import { SaveError } from '../db/files.ts';
import { t } from '../i18n/index.ts';

const TOAST_MS = 1800;
let shown = '';
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const show = (text: string) => {
  shown = text;
  for (const l of listeners) l();
};

// Not 'click': a slow mouse click that saves a field would take its own error away when let go.
const NEXT_ACTION = ['pointerdown', 'keydown', 'popstate'] as const;
const clear = () => {
  clearTimeout(timer);
  for (const e of NEXT_ACTION) removeEventListener(e, clear, true);
  show('');
};
/** A short result at the edge of the screen. It leaves on its own. */
export function toast(text: string): void {
  clear();
  show(text);
  timer = setTimeout(clear, TOAST_MS);
}
/** An instruction or an error. It stays until the next action, so that it can be read. */
export function notice(text: string): void {
  clear();
  show(text);
  for (const e of NEXT_ACTION) addEventListener(e, clear, true);
}
export const useToast = (): string =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => shown,
  );

const errorText = (e: unknown): string => {
  if (e instanceof GoalError) return t.goalError[e.code];
  return e instanceof SaveError ? t.saveError[e.code] : t.app.error;
};

/** Waits for a change and says so if it fails. True if it worked. */
export async function attempt(action: Promise<unknown>): Promise<boolean> {
  try {
    await action;
    return true;
  } catch (e) {
    notice(errorText(e));
    return false;
  }
}
