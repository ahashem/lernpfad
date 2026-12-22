import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { useApp } from '../../app/context.ts';
import { useMedia } from '../../app/hooks.ts';
import { flatSteps } from '../../domain/progress.ts';
import type { ID } from '../../domain/types.ts';
import { nextStepId, stepAccess } from '../../domain/unlock.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../../ui/Dialog/Dialog.tsx';
import { EmptyGoals, GoalBanner, GoalChips, groupOf } from '../../ui/Goals/Goals.tsx';
import { Header } from '../../ui/Header/Header.tsx';
import { InstallCard } from '../../ui/Install/InstallCard.tsx';
import { PathMap } from '../../ui/PathMap/PathMap.tsx';
import shared from '../../ui/shared.module.css';
import { StepPanel } from '../../ui/StepPanel/StepPanel.tsx';
import { SubjectRail } from '../../ui/SubjectRail/SubjectRail.tsx';
import { TodayCard } from '../../ui/TodayCard/TodayCard.tsx';
import { WordArt } from '../../ui/WordArt/WordArt.tsx';
import s from './Journey.module.css';

const BadgesDialog = lazy(() => import('../../ui/Badges/BadgesDialog.tsx'));
const GoalEditor = lazy(() => import('../../ui/GoalEditor/GoalEditor.tsx'));
const HomeworkDialog = lazy(() => import('../../ui/Homework/HomeworkDialog.tsx'));
const LookBackDialog = lazy(() => import('../../ui/LookBack/LookBackDialog.tsx'));
const SwitcherDialog = lazy(() => import('../../ui/Switcher/SwitcherDialog.tsx'));

type Open = 'badges' | 'new' | 'edit' | 'homework' | 'lookback' | 'switch' | null;

export function Journey({ hint, onHintDone }: { hint: boolean; onHintDone: () => void }) {
  const { data, progress, stage, ctx, subject, canEdit, parent } = useApp();
  // Selections live in memory only.
  const [subjectId, setSubjectId] = useState<ID | null>(null),
    [goalId, setGoalId] = useState<ID | null>(null),
    [stepId, setStepId] = useState<ID | null>(null);
  const [open, setOpen] = useState<Open>(null),
    [sheet, setSheet] = useState(false);
  const narrow = useMedia('(max-width: 999px)');

  const goals = useMemo(
    () => data.goals.filter((g) => !subjectId || g.subjectId === subjectId),
    [data.goals, subjectId],
  );
  const goal =
    goals.find((g) => g.id === goalId) ??
    goals.find((g) => groupOf(g, ctx.today) === 'main') ??
    goals[0] ??
    null;
  const access = useMemo(
    () => (goal ? stepAccess(goal, progress, data.opened, ctx.today) : new Map()),
    [goal, progress, data.opened, ctx.today],
  );
  const steps = goal ? flatSteps(goal) : [];
  const step =
    steps.find((x) => x.step.id === stepId)?.step.id ??
    (goal && nextStepId(goal, progress, access, ctx.today)) ??
    steps[0]?.step.id ??
    null;

  const show = (id: ID, target?: ID) => {
    setSubjectId(null);
    setGoalId(id);
    setStepId(target ?? null);
    if (narrow && target) setSheet(true);
  };
  const pickStep = useCallback((id: ID) => {
    setStepId(id);
    setSheet(true);
  }, []);
  const close = () => setOpen(null);
  const saved = (id?: ID) => {
    close();
    if (id) {
      setGoalId(id);
      setStepId(null);
      if (subjectId) setSubjectId(null);
    }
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
            onSelect={(id) => {
              setSubjectId(id);
              setGoalId(null);
              setStepId(null);
            }}
          />
          <div className={s.middle}>
            {(goals.length > 0 || canEdit) && (
              <GoalChips
                goals={goals}
                selected={goal?.id ?? null}
                onSelect={(id) => {
                  setGoalId(id);
                  setStepId(null);
                }}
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
        <Suspense fallback={null}>
          {open === 'badges' && <BadgesDialog onClose={close} />}
          {open === 'switch' && <SwitcherDialog onClose={close} />}
          {open === 'homework' && <HomeworkDialog subjectId={subjectId} onClose={saved} />}
          {open === 'new' && <GoalEditor goal={null} subjectId={subjectId} onClose={saved} />}
          {open === 'edit' && goal && (
            <GoalEditor goal={goal} subjectId={subjectId} onClose={saved} />
          )}
          {open === 'lookback' && goal && <LookBackDialog goal={goal} onClose={close} />}
        </Suspense>
      </main>
    </>
  );
}
