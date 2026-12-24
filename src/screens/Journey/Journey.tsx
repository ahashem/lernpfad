import { BadgesDialog } from '../../ui/Badges/BadgesDialog.tsx';
import { GoalEditor } from '../../ui/GoalEditor/GoalEditor.tsx';
import { HomeworkDialog } from '../../ui/Homework/HomeworkDialog.tsx';
import { LookBackDialog } from '../../ui/LookBack/LookBackDialog.tsx';
import { SwitcherDialog } from '../../ui/Switcher/SwitcherDialog.tsx';
import { useRef, useState, type RefObject } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt, toast } from '../../app/feedback.ts';
import { go } from '../../app/hooks.ts';
import { endIntro } from '../../db/profiles.ts';
import { hasPath } from '../../domain/progress.ts';
import { weekLeads } from '../../domain/week.ts';
import type { Goal, ID } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../../ui/Dialog/Dialog.tsx';
import { GoalBanner } from '../../ui/Goals/GoalBanner.tsx';
import { GoalList } from '../../ui/Goals/Goals.tsx';
import { TestDialog } from '../../ui/Goals/TestDialog.tsx';
import { Handover } from '../../ui/Handover/Handover.tsx';
import { Header } from '../../ui/Header/Header.tsx';
import { InstallCard } from '../../ui/Install/InstallCard.tsx';
import { InstallReminder } from '../../ui/Install/InstallReminder.tsx';
import { PlanDialog } from '../../ui/Plan/PlanDialog.tsx';
import { PathMap } from '../../ui/PathMap/PathMap.tsx';
import { NewYearButton } from '../../ui/SchoolYear/NewYearButton.tsx';
import { StepPanel } from '../../ui/StepPanel/StepPanel.tsx';
import { TodayCard } from '../../ui/TodayCard/TodayCard.tsx';
import { Tour } from '../../ui/Tour/Tour.tsx';
import { TourOffer } from '../../ui/Tour/TourOffer.tsx';
import { WeekGoalDialog } from '../../ui/WeekGoal/WeekGoalDialog.tsx';
import { WeekPath } from '../../ui/WeekStrip/WeekPath.tsx';
import { WeekStrip } from '../../ui/WeekStrip/WeekStrip.tsx';
import s from './Journey.module.css';
import { useSelection, type JourneySelection } from './useSelection.ts';

type Open =
  | 'badges'
  | 'new'
  | 'plan'
  | 'edit'
  | 'topics'
  | 'homework'
  | 'lookback'
  | 'switch'
  | 'week'
  | null;

interface DialogProps {
  open: Open;
  goal: Goal | null;
  subjectId: ID | null;
  onClose: () => void;
  onTour: () => void;
  onSaved: (id?: ID) => void;
}
function Dialogs({ open, goal, subjectId, onClose, onTour, onSaved }: DialogProps) {
  const { canEdit } = useApp();
  return (
    <>
      {open === 'badges' && <BadgesDialog onClose={onClose} />}
      {open === 'switch' && <SwitcherDialog onClose={onClose} onTour={onTour} />}
      {open === 'week' && <WeekGoalDialog onClose={onClose} />}
      {open === 'homework' && <HomeworkDialog subjectId={subjectId} onClose={onSaved} />}
      {open === 'new' &&
        (canEdit ? (
          <GoalEditor goal={null} subjectId={subjectId} onClose={onSaved} />
        ) : (
          <TestDialog subjectId={subjectId} onClose={onSaved} />
        ))}
      {open === 'plan' && <PlanDialog onClose={onClose} />}
      {(open === 'edit' || open === 'topics') && goal && (
        <GoalEditor
          goal={goal}
          subjectId={subjectId}
          startOn={open === 'topics' ? 'suggest' : 'list'}
          onClose={onSaved}
        />
      )}
      {open === 'lookback' && goal && <LookBackDialog goal={goal} onClose={onClose} />}
    </>
  );
}

function PathView({
  selection: { goal, pathGoal, pathAccess, step, select },
  week,
  revealRef,
  onPick,
  onOpen,
  onPlan,
}: {
  selection: JourneySelection;
  /** The week stands where the path would be. */
  week: boolean;
  /** Set when a path was picked on the other page, so that it comes into view. */
  revealRef: RefObject<boolean>;
  onPick: (goalId: ID, stepId: ID) => void;
  onOpen: (dialog: Open) => void;
  onPlan: () => void;
}) {
  const { progress, stage, ctx, subject } = useApp();
  // The dialogs work on the picked goal.
  const heading = (of: Goal) => {
    const open = (dialog: Open) => {
      select({ goalId: of.id });
      onOpen(dialog);
    };
    return (
      <GoalBanner
        goal={of}
        onEdit={() => open('edit')}
        onTopics={() => open('topics')}
        onLookBack={() => open('lookback')}
      />
    );
  };
  // Homework has no path. Its heading says what was just picked or entered.
  const homework = goal && !hasPath(goal) && heading(goal);
  if (week || !pathGoal)
    return (
      <>
        {homework}
        <WeekPath onWeekGoal={() => onOpen('week')} onPlan={onPlan} />
      </>
    );
  return (
    <>
      {homework}
      <section
        className={s.path}
        data-tour="path"
        ref={(el) => {
          if (!el || !revealRef.current) return;
          revealRef.current = false;
          el.scrollIntoView();
        }}
      >
        {heading(pathGoal)}
        <PathMap
          goal={pathGoal}
          color={subject(pathGoal.subjectId)?.color}
          progress={progress}
          access={pathAccess}
          today={ctx.today}
          selected={pathGoal.id === goal?.id ? step : null}
          rowH={stage.rowH}
          onSelect={(stepId) => onPick(pathGoal.id, stepId)}
        />
      </section>
    </>
  );
}

interface JourneyProps {
  page: 'today' | 'goals';
  fresh: boolean;
  onFreshDone: () => void;
}

export function Journey({ page, fresh, onFreshDone }: JourneyProps) {
  const { data, parent, ctx, stage, canEdit } = useApp();
  const selection = useSelection(),
    { goals, goal, pathGoal, step, access, select } = selection;
  const [open, setOpen] = useState<Open>(null),
    [sheet, setSheet] = useState(false),
    [tour, setTour] = useState(false),
    [filter, setFilter] = useState<ID | null>(null),
    // A path picked on the other page shows even while the week leads.
    [chosen, setChosen] = useState<ID | null>(null),
    revealRef = useRef(false);

  const show = (goalId: ID, stepId: ID | null = null) => {
    select({ goalId, stepId });
    // Without a step the sheet shows the next one.
    setSheet(true);
  };
  const pickStep = (goalId: ID, stepId: ID) => {
    // Pinning the goal keeps the sheet from moving to another one when a rating changes the order.
    select({ goalId, stepId });
    setSheet(true);
  };
  const openGoal = (picked: Goal) => {
    // Homework has no path, so its tasks open at once.
    if (!hasPath(picked)) return show(picked.id);
    select({ goalId: picked.id, stepId: null });
    setChosen(picked.id);
    revealRef.current = true;
    go('/');
  };
  const editGoal = (picked: Goal) => {
    select({ goalId: picked.id, stepId: null });
    setOpen('edit');
  };
  const close = () => setOpen(null);
  const saved = (id?: ID) => {
    close();
    if (id) select({ goalId: id, stepId: null });
  };
  const startTour = () => {
    go('/');
    setTour(true);
    void attempt(endIntro(data.profile.id, 'tour'));
  };
  const plan = () => (canEdit || stage.childPlans ? setOpen('plan') : toast(t.firstDay.askParent));
  const week = pathGoal?.id !== chosen && weekLeads(goals, ctx.today);
  const panel =
    goal && step ? <StepPanel key={step} goal={goal} stepId={step} access={access} /> : null;

  return (
    <>
      <Header
        page={page}
        onToday={() => {
          select({ goalId: null, stepId: null });
          setChosen(null);
        }}
        onHomework={() => setOpen('homework')}
        onBadges={() => setOpen('badges')}
        onSwitch={() => setOpen('switch')}
      />
      <main className={s.main}>
        {page === 'today' ? (
          <Handover
            pending={fresh}
            onEdit={editGoal}
            onHomework={() => setOpen('homework')}
            onTour={startTour}
            onDone={onFreshDone}
          >
            <NewYearButton />
            <div className={s.columns}>
              <div className={s.today}>
                <TourOffer onStart={startTour} />
                {!parent && <InstallReminder />}
                <TodayCard
                  onShow={show}
                  onHomework={() => setOpen('homework')}
                  onTest={() => setOpen('new')}
                  onRoutine={plan}
                />
              </div>
              <div className={s.way}>
                <PathView
                  selection={selection}
                  week={week}
                  revealRef={revealRef}
                  onPick={pickStep}
                  onOpen={setOpen}
                  onPlan={plan}
                />
              </div>
            </div>
            {!week && <WeekStrip onWeekGoal={() => setOpen('week')} onPlan={plan} />}
            {parent && <InstallCard />}
            {tour && <Tour onEnd={() => setTour(false)} />}
          </Handover>
        ) : (
          <>
            {parent && <InstallCard />}
            <GoalList
              subjectId={filter}
              onSubject={setFilter}
              onOpen={openGoal}
              onEdit={editGoal}
              onAdd={() => setOpen('new')}
            />
          </>
        )}
        {sheet && panel && (
          <Dialog title={t.step.panel} sheet hideTitle onClose={() => setSheet(false)}>
            {panel}
          </Dialog>
        )}
        <Dialogs
          open={open}
          goal={goal}
          subjectId={page === 'goals' ? filter : null}
          onClose={close}
          onTour={startTour}
          onSaved={saved}
        />
      </main>
    </>
  );
}
