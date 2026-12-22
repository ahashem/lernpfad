import { createContext, useContext } from 'react';
import type { EffectiveStage } from '../config/stages.ts';
import type { Celebration } from '../domain/celebrate.ts';
import type { Progress } from '../domain/progress.ts';
import type { Ctx, ID, ProfileData, Subject } from '../domain/types.ts';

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
  subject: (id: ID) => Subject | undefined;
  toast: (text: string) => void;
  /** Runs a child's action and shows its one celebration. */
  run: (action: Promise<Celebration | null>) => Promise<void>;
  /** Runs any other change; failures become a toast. */
  attempt: <T>(action: Promise<T>) => Promise<T | undefined>;
  switchTo: (id: ID | null) => void;
  calendar: {
    missing: boolean;
    info: { schoolYear: string; source: string; retrieved: string } | null;
  };
}
export const AppContext = createContext<AppState | null>(null);
export function useApp(): AppState {
  const v = useContext(AppContext);
  if (!v) throw new Error('AppContext is missing');
  return v;
}
