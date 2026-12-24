import { fileText } from '../db/files.ts';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { muslimPackOn, packsOn } from '../config/flags.ts';
import { schoolYearOf, toDay, isDay } from '../domain/dates.ts';
import type { Day, DayRange, OfficialPack, RoutinePack } from '../domain/types.ts';

/** The device asks for less motion, or calm mode is on for this child. */
export const reducedMotion = () =>
  document.documentElement.dataset.calm !== undefined ||
  matchMedia('(prefers-reduced-motion: reduce)').matches;

export function useHash(): string {
  return useSyncExternalStore(
    (cb) => {
      addEventListener('hashchange', cb);
      return () => removeEventListener('hashchange', cb);
    },
    () => location.hash.replace(/^#/, '') || '/',
  );
}
export const go = (path: string) => {
  location.hash = path;
};

/** The build writes the page for a new family into index.html. The app takes its place. */
export const removeStartPage = () => document.getElementById('start')?.remove();

/** The local day. Moves on at midnight while the page stays open. */
export function useToday(): Day {
  const [day, setDay] = useState(() => toDay(new Date()));
  useEffect(() => {
    const check = () => setDay(toDay(new Date()));
    const timer = setInterval(check, 20_000);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  return day;
}

/* localStorage holds only these. The app works without them. */
type Key = 'lp.activeProfile' | 'lp.skin' | 'lp.installClosed';
export function remember(key: Key, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* blocked */
  }
}
export function recall(key: Key): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/* ---------- static files of this site ---------- */
const json = async (path: string): Promise<unknown> => {
  const r = await fetch(`${import.meta.env.BASE_URL}${path}`);
  if (!r.ok) throw new Error(path);
  return r.json();
};
/** A file of packs. Empty while switched off, and when the file cannot be loaded. */
function usePacks<T>(name: string, on: boolean): T[] {
  const [packs, setPacks] = useState<T[]>([]);
  useEffect(() => {
    if (!on) return;
    // Without the file there are no suggestions and nothing is lost. A unit test checks its content.
    json(`packs/${name}.json`)
      .then((file) => setPacks(file as T[]))
      .catch(() => setPacks([]));
  }, [name, on]);
  return packs;
}
export const useOfficialPacks = () => usePacks<OfficialPack>('official', packsOn());
export const useRoutinePacks = () => [
  ...usePacks<RoutinePack>('routines', packsOn()),
  ...usePacks<RoutinePack>('muslim', muslimPackOn()),
];

/* holiday calendars */
interface CalendarFile {
  schoolYear: string;
  source: string;
  retrieved: string;
  holidays: { name: string; from: Day; to: Day }[];
}
export interface CalendarState {
  ranges: DayRange[];
  missing: boolean;
  info: CalendarFile | null;
}
const NONE: CalendarState = { ranges: [], missing: true, info: null };

export function useCalendar(region: string | null, today: Day): CalendarState {
  const [state, setState] = useState<{ region: string | null; value: CalendarState }>({
    region: null,
    value: NONE,
  });
  const year = schoolYearOf(today);
  useEffect(() => {
    let live = true;
    if (!region) return;
    (async () => {
      const index = (await json('calendars/index.json')) as Record<string, string[]>;
      const files = (await Promise.all(
        (index[region] ?? []).map((y) => json(`calendars/${region}/${y}.json`)),
      )) as CalendarFile[];
      const info = files.find((f) => f.schoolYear === year) ?? null;
      const ranges = files.flatMap((f) => f.holidays).filter((h) => isDay(h.from) && isDay(h.to));
      if (live) setState({ region, value: { ranges, missing: !info, info } });
    })().catch(() => {
      if (live) setState({ region, value: NONE });
    });
    return () => {
      live = false;
    };
  }, [region, year]);
  return region && state.region === region ? state.value : NONE;
}

/* ---------- platform ---------- */
export const isStandalone = (): boolean =>
  matchMedia('(display-mode: standalone)').matches ||
  (navigator as { standalone?: boolean }).standalone === true;
export const isIos = (): boolean =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
export const isSafari = (): boolean =>
  isIos() ||
  (/Safari/.test(navigator.userAgent) &&
    !/Chrome|Chromium|Android|Edg|OPR|Firefox/.test(navigator.userAgent));

/** A double tap on the same thing counts once. */
const taps = new Map<string, number>();
export function firstTap(key: string): boolean {
  const now = performance.now(),
    last = taps.get(key);
  taps.set(key, now);
  return last === undefined || now - last > 500;
}

export async function saveFile(name: string, content: unknown): Promise<boolean> {
  const file = new File([fileText(content)], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false;
    }
  }
  const url = URL.createObjectURL(file),
    a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}
/** The device's share menu on phones and tablets, else the clipboard. Says what happened. */
export async function shareLink(url: string): Promise<'shared' | 'copied' | 'closed'> {
  if (typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ url });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'closed';
    }
  }
  await navigator.clipboard.writeText(url);
  return 'copied';
}
export const fileSafe = (s: string): string =>
  s
    .trim()
    .replace(/[^\p{L}\p{N}_-]+/gu, '-')
    .slice(0, 40) || 'x';
