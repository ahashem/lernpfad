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
import { forStudent, type Voiced } from '../domain/wording.ts';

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
  /** No lock: the child edits the goals and opens the settings. */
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
/**
 * A section of texts for whoever reads it: "du" for a student from Klasse 7, else "ihr".
 * Screens without a child are for parents.
 */
export function useWords<T extends Voiced<T>>(words: T): T {
  return useContext(AppContext)?.stage.student ? forStudent(words) : words;
}
export function useApp(): AppState {
  const v = useContext(AppContext);
  if (!v) throw new Error('AppContext is missing');
  return v;
}
