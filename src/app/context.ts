import { createContext, useContext } from 'react';
import type { EffectiveStage } from '../config/stages.ts';
import type { Celebration } from '../domain/celebrate.ts';
import type { Progress } from '../domain/progress.ts';
import type {
  Ctx,
  DayRange,
  ID,
  ProfileData,
  RoutinePack,
  Subject,
  Suggestions,
} from '../domain/types.ts';

export interface AppState {
  data: ProfileData;
  progress: Progress;
  stage: EffectiveStage;
  ctx: Ctx;
  /** Parent mode is open. Memory only. */
  parent: boolean;
  setParent: (on: boolean) => void;
  /** Editing is allowed: parent mode, or a profile without a gate. */
  canEdit: boolean;
  /** Students who edit their own goals get neutral wording. */
  neutral: boolean;
  subject: (id: ID | undefined) => Subject | undefined;
  /** Suggested topics for this child, by subject key. */
  suggestions: ReadonlyMap<string, Suggestions>;
  /** The suggested daily routines for this child's stage. */
  routines: readonly RoutinePack[];
  /** Runs a child's action and shows its one celebration, with a short note about the action itself. */
  run: (action: Promise<Celebration | null>, note?: string) => Promise<boolean>;
  switchTo: (id: ID | null) => void;
  calendar: {
    missing: boolean;
    /** The school holidays and public holidays of the region. */
    ranges: readonly DayRange[];
    info: { schoolYear: string; source: string; retrieved: string } | null;
  };
}
export const AppContext = createContext<AppState | null>(null);
export function useApp(): AppState {
  const v = useContext(AppContext);
  if (!v) throw new Error('AppContext is missing');
  return v;
}
