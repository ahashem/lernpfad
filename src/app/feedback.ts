import { useSyncExternalStore } from 'react';
import { t } from '../i18n/index.ts';

const TOAST_MS = 1800;
let shown = '';
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const show = (text: string) => {
  shown = text;
  for (const l of listeners) l();
};

/** A short message at the edge of the screen. */
export function toast(text: string): void {
  clearTimeout(timer);
  show(text);
  timer = setTimeout(() => show(''), TOAST_MS);
}
export const useToast = (): string =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => shown,
  );

/** Waits for a change and says so if it fails. True if it worked. */
export async function attempt(action: Promise<unknown>): Promise<boolean> {
  try {
    await action;
    return true;
  } catch {
    toast(t.app.error);
    return false;
  }
}
