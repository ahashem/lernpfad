import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { stageOf } from '../../config/stages.ts';
import type { Celebration } from '../../domain/celebrate.ts';
import { makeIsFree, weekday } from '../../domain/dates.ts';
import { buildProgress } from '../../domain/progress.ts';
import type { Ctx, ID, ProfileData } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Journey } from '../Journey/Journey.tsx';
import { CelebrationDialog, partyFor, partyText } from '../../ui/Celebration/Celebration.tsx';
import { AppContext, type AppState } from '../../app/context.ts';
import { remember, useCalendar, useToday } from '../../app/hooks.ts';

const Settings = lazy(() =>
  import('../Settings/Settings.tsx').then((m) => ({ default: m.Settings })),
);

interface Props {
  data: ProfileData;
  path: string;
  fresh: boolean;
  onFreshDone: () => void;
  toast: (text: string) => void;
  switchTo: (id: ID | null) => void;
}

/** Everything that belongs to one child. Mounted again on every profile switch, which also closes parent mode. */
export function ProfileApp({ data, path, fresh, onFreshDone, toast, switchTo }: Props) {
  const { profile, freeDays } = data;
  const [parent, setParent] = useState(fresh && profile.editGate === 'hold'),
    [event, setEvent] = useState<{ event: Celebration; pieces: number } | null>(null);
  const today = useToday(),
    calendar = useCalendar(profile.region, today);
  const stage = useMemo(() => stageOf(profile), [profile]),
    progress = useMemo(() => buildProgress(data), [data]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.skin = profile.skin;
    root.style.setProperty('--fs-base', `${stage.bodyPx}px`);
    root.toggleAttribute('data-wide', stage.wideText);
    root.toggleAttribute('data-calm', stage.calm);
    remember('lp.skin', profile.skin);
  }, [profile.skin, stage.bodyPx, stage.wideText, stage.calm]);

  const ctx = useMemo((): Ctx => {
    const isFree = makeIsFree([...calendar.ranges, ...freeDays]),
      week = profile.tasksByWeekday;
    return {
      today,
      get now() {
        return Date.now();
      },
      isFree: (day) => isFree(day) || week?.[weekday(day)] === 0,
    };
  }, [today, calendar.ranges, freeDays, profile.tasksByWeekday]);

  const attempt = useCallback(
    async <T,>(action: Promise<T>): Promise<T | undefined> => {
      try {
        return await action;
      } catch {
        toast(t.app.error);
        return undefined;
      }
    },
    [toast],
  );
  const latest = useRef({ mode: stage.celebration, subjects: data.subjects });
  useEffect(() => {
    latest.current = { mode: stage.celebration, subjects: data.subjects };
  });
  const run = useCallback(
    async (action: Promise<Celebration | null>) => {
      const c = await attempt(action);
      if (!c) return;
      const { dialog, pieces } = partyFor(c, latest.current.mode);
      if (dialog) setEvent({ event: c, pieces });
      else toast(partyText(c, latest.current.subjects).title);
    },
    [attempt, toast],
  );

  const state = useMemo(
    (): AppState => ({
      data,
      progress,
      stage,
      ctx,
      parent,
      setParent,
      canEdit: parent || profile.editGate === 'none',
      neutral: profile.editGate === 'none',
      subject: (id) => data.subjects.find((x) => x.id === id),
      toast,
      run,
      attempt,
      switchTo,
      calendar,
    }),
    [data, progress, stage, ctx, parent, profile.editGate, toast, run, attempt, switchTo, calendar],
  );

  return (
    <AppContext value={state}>
      {path === '/settings' ? (
        <Suspense fallback={<p>{t.app.loading}</p>}>
          <Settings />
        </Suspense>
      ) : (
        <Journey hint={fresh} onHintDone={onFreshDone} />
      )}
      {event && (
        <CelebrationDialog
          event={event.event}
          pieces={event.pieces}
          subjects={data.subjects}
          onClose={() => setEvent(null)}
        />
      )}
    </AppContext>
  );
}
