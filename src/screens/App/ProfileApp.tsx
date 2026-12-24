import { Settings } from '../Settings/Settings.tsx';
import { useLayoutEffect, useState } from 'react';
import { attempt, toast } from '../../app/feedback.ts';
import { stageOf } from '../../config/stages.ts';
import type { Celebration } from '../../domain/celebrate.ts';
import { makeIsFree, weekday } from '../../domain/dates.ts';
import { buildProgress } from '../../domain/progress.ts';
import { suggestionsFor } from '../../domain/suggestions.ts';
import type { Ctx, ID, ProfileData } from '../../domain/types.ts';
import { Journey } from '../Journey/Journey.tsx';
import { singleGoal } from '../../db/pack.ts';
import { AcceptPack } from '../Share/AcceptPack.tsx';
import { isPackPath, PackScreen } from '../Share/PackScreen.tsx';
import { PACKS_PATH, SHELF_PATH } from '../../config/paths.ts';
import { ShelfScreen } from '../Share/ShelfScreen.tsx';
import { packsPageOn, shareOn } from '../../config/flags.ts';
import { PacksScreen } from '../Settings/PacksScreen.tsx';
import { CelebrationDialog, partyFor, partyText } from '../../ui/Celebration/Celebration.tsx';
import { AppContext, type AppState } from '../../app/context.ts';
import {
  remember,
  useCalendar,
  useOfficialPacks,
  useRoutinePacks,
  useToday,
} from '../../app/hooks.ts';

interface Props {
  data: ProfileData;
  path: string;
  fresh: boolean;
  onFreshDone: () => void;
  switchTo: (id: ID | null) => void;
}

/** Everything that belongs to one child. Mounted again on every profile switch, which also closes parent mode. */
export function ProfileApp({ data, path, fresh, onFreshDone, switchTo }: Props) {
  const { profile, freeDays } = data;
  const [parent, setParent] = useState(fresh && profile.editGate === 'hold'),
    [event, setEvent] = useState<{ event: Celebration; pieces: number } | null>(null);
  const today = useToday(),
    calendar = useCalendar(profile.region, today),
    packs = useOfficialPacks(),
    routines = useRoutinePacks();
  const stage = stageOf(profile),
    progress = buildProgress(data);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.skin = profile.skin;
    root.style.setProperty('--fs-base', `${stage.bodyPx}px`);
    root.toggleAttribute('data-wide', stage.wideText);
    root.toggleAttribute('data-calm', stage.calm);
    remember('lp.skin', profile.skin);
  }, [profile.skin, stage.bodyPx, stage.wideText, stage.calm]);

  const isFree = makeIsFree([...calendar.ranges, ...freeDays]),
    week = profile.tasksByWeekday;
  const ctx: Ctx = {
    today,
    get now() {
      return Date.now();
    },
    isFree: (day) => isFree(day) || week?.[weekday(day)] === 0,
  };
  const celebrate = (c: Celebration | null, note = '') => {
    const party = c && partyFor(c, stage.celebration);
    if (c && party?.dialog) setEvent({ event: c, pieces: party.pieces });
    const title = c && !party?.dialog ? partyText(c, data.subjects).title : '';
    const text = [title, note].filter(Boolean).join(' ');
    if (text) toast(text);
  };
  const state: AppState = {
    data,
    progress,
    stage,
    ctx,
    parent,
    setParent,
    canEdit: parent || profile.editGate === 'none',
    neutral: profile.editGate === 'none',
    subject: (id) => data.subjects.find((x) => x.id === id),
    suggestions: suggestionsFor(packs, profile),
    routines: routines.filter((x) => x.stages.includes(stage.id)),
    run: (action, note) => attempt(action.then((c) => celebrate(c, note))),
    switchTo,
    calendar,
  };

  return (
    <AppContext value={state}>
      {path === '/settings' ? (
        <Settings />
      ) : packsPageOn() && path === PACKS_PATH ? (
        <PacksScreen />
      ) : shareOn() && isPackPath(path) ? (
        <PackScreen path={path} replaces={(pack) => state.canEdit && !singleGoal(pack)}>
          {(pack) => <AcceptPack pack={pack} path={path} />}
        </PackScreen>
      ) : shareOn() && path === SHELF_PATH ? (
        <ShelfScreen />
      ) : (
        <Journey
          page={path === '/ziele' ? 'goals' : 'today'}
          fresh={fresh}
          onFreshDone={onFreshDone}
        />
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
