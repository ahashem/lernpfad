import { lazy, Suspense, useCallback, useState } from 'react';
import { useApp } from '../../app/context.ts';
import { useMedia } from '../../app/hooks.ts';
import type { Goal, ID } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../../ui/Dialog/Dialog.tsx';
import { EmptyGoals, GoalBanner } from '../../ui/Goals/GoalBanner.tsx';
import { GoalChips } from '../../ui/Goals/Goals.tsx';
import { Header } from '../../ui/Header/Header.tsx';
import { InstallCard } from '../../ui/Install/InstallCard.tsx';
import { PathMap } from '../../ui/PathMap/PathMap.tsx';
import shared from '../../ui/shared.module.css';
import { StepPanel } from '../../ui/StepPanel/StepPanel.tsx';
import { SubjectRail } from '../../ui/SubjectRail/SubjectRail.tsx';
import { TodayCard } from '../../ui/TodayCard/TodayCard.tsx';
import { WordArt } from '../../ui/WordArt/WordArt.tsx';
import s from './Journey.module.css';
import { useSelection } from './useSelection.ts';

const BadgesDialog = lazy(() =>
  import('../../ui/Badges/BadgesDialog.tsx').then((m) => ({ default: m.BadgesDialog })),
);
const GoalEditor = lazy(() =>
  import('../../ui/GoalEditor/GoalEditor.tsx').then((m) => ({ default: m.GoalEditor })),
);
const HomeworkDialog = lazy(() =>
  import('../../ui/Homework/HomeworkDialog.tsx').then((m) => ({ default: m.HomeworkDialog })),
);
const LookBackDialog = lazy(() =>
  import('../../ui/LookBack/LookBackDialog.tsx').then((m) => ({ default: m.LookBackDialog })),
);
const SwitcherDialog = lazy(() =>
  import('../../ui/Switcher/SwitcherDialog.tsx').then((m) => ({ default: m.SwitcherDialog })),
);

type Open = 'badges' | 'new' | 'edit' | 'homework' | 'lookback' | 'switch' | null;

interface DialogProps {
  open: Open;
  goal: Goal | null;
  subjectId: ID | null;
  onClose: () => void;
  onSaved: (id?: ID) => void;
}
function Dialogs({ open, goal, subjectId, onClose, onSaved }: DialogProps) {
  return (
    <Suspense fallback={null}>
      {open === 'badges' && <BadgesDialog onClose={onClose} />}
      {open === 'switch' && <SwitcherDialog onClose={onClose} />}
      {open === 'homework' && <HomeworkDialog subjectId={subjectId} onClose={onSaved} />}
      {open === 'new' && <GoalEditor goal={null} subjectId={subjectId} onClose={onSaved} />}
      {open === 'edit' && goal && (
        <GoalEditor goal={goal} subjectId={subjectId} onClose={onSaved} />
      )}
      {open === 'lookback' && goal && <LookBackDialog goal={goal} onClose={onClose} />}
    </Suspense>
  );
}

export function Journey({ hint, onHintDone }: { hint: boolean; onHintDone: () => void }) {
  const { data, progress, stage, ctx, subject, canEdit, parent } = useApp();
  const { subjectId, goals, goal, step, access, select } = useSelection();
  const [open, setOpen] = useState<Open>(null),
    [sheet, setSheet] = useState(false);
  const narrow = useMedia('(max-width: 999px)');

  const show = (goalId: ID, stepId: ID | null = null) => {
    select({ goalId, stepId, subjectId: null });
    if (narrow && stepId) setSheet(true);
  };
  const pickStep = useCallback(
    (stepId: ID) => {
      select({ stepId });
      setSheet(true);
    },
    [select],
  );
  const close = () => setOpen(null);
  const saved = (id?: ID) => {
    close();
    if (id) select({ goalId: id, stepId: null, subjectId: null });
  };
  const panel =
    goal && step ? <StepPanel key={step} goal={goal} stepId={step} access={access} /> : null;

  return (
    <>
      {stage.header === 'art' ? (
        <WordArt text={data.profile.motto} />
      ) : (
        <h1 className={s.motto}>{data.profile.motto}</h1>
      )}
      <Header
        onBadges={() => setOpen('badges')}
        onSwitch={() => setOpen('switch')}
        hint={hint}
        onHintDone={onHintDone}
      />
      <main className={s.main}>
        <div className={s.today}>
          <TodayCard onShow={show} onHomework={() => setOpen('homework')} />
        </div>
        {parent && <InstallCard />}
        <div className={s.app}>
          <SubjectRail
            selected={subjectId}
            onSelect={(id) => select({ subjectId: id, goalId: null, stepId: null })}
          />
          <div className={s.middle}>
            {(goals.length > 0 || canEdit) && (
              <GoalChips
                goals={goals}
                selected={goal?.id ?? null}
                onSelect={(goalId) => select({ goalId, stepId: null })}
                onAdd={() => setOpen('new')}
              />
            )}
            {goal ? (
              <>
                <GoalBanner
                  goal={goal}
                  onEdit={() => setOpen('edit')}
                  onLookBack={() => setOpen('lookback')}
                />
                <PathMap
                  goal={goal}
                  color={subject(goal.subjectId)?.color}
                  progress={progress}
                  access={access}
                  today={ctx.today}
                  selected={step}
                  rowH={stage.rowH}
                  onSelect={pickStep}
                />
              </>
            ) : (
              <EmptyGoals onAdd={() => setOpen('new')} />
            )}
          </div>
          {!narrow && (
            <aside className={`${shared.panel} ${s.detail}`} aria-label={t.step.panel}>
              {panel ?? <p className={shared.help}>{t.step.pick}</p>}
            </aside>
          )}
        </div>
        {narrow && sheet && panel && (
          <Dialog title={t.step.panel} sheet hideTitle onClose={() => setSheet(false)}>
            {panel}
          </Dialog>
        )}
        <Dialogs open={open} goal={goal} subjectId={subjectId} onClose={close} onSaved={saved} />
      </main>
    </>
  );
}
