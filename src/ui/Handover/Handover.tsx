import IconLock from '@tabler/icons-react/icons/IconLock';
import { useState, type ReactNode } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt } from '../../app/feedback.ts';
import { addRoutineOnce, makeRoutine } from '../../db/goals.ts';
import { endIntro } from '../../db/profiles.ts';
import { useProfiles } from '../../db/index.ts';
import { activeGoals, isTest } from '../../domain/progress.ts';
import type { Goal } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import { useDay } from '../TodayCard/useDay.ts';
import s from './Handover.module.css';

/** The plan is still empty: one small thing makes sure that something real is ready. */
function FirstThing({ onHomework, onSkip }: { onHomework: () => void; onSkip: () => void }) {
  const { data } = useApp();
  const { id, nickname } = data.profile;
  return (
    <section className={`${shared.panel} ${shared.stack}`}>
      <h2 className={s.title}>{t.handover.firstTitle(nickname)}</h2>
      <p>{t.handover.firstText}</p>
      <ul className={shared.stack}>
        {t.template.habit[0]!.steps.map((habit) => (
          <li key={habit}>
            <button
              type="button"
              className={s.choice}
              onClick={() => void attempt(addRoutineOnce(makeRoutine(id, habit, [habit])))}
            >
              <b>{habit}</b>
              <small>{t.time.daily}</small>
            </button>
          </li>
        ))}
        <li>
          <button type="button" className={s.choice} onClick={onHomework}>
            <b>{t.firstDay.homework[0]}</b>
            <small>{t.firstDay.homework[1]}</small>
          </button>
        </li>
      </ul>
      <button type="button" className={shared.ghost} onClick={onSkip}>
        {t.handover.nothing}
      </button>
    </section>
  );
}

interface Actions {
  onEdit: (goal: Goal) => void;
  onHomework: () => void;
  onTour: () => void;
  onDone: () => void;
}

function Ready({ onEdit, onTour, onDone }: Omit<Actions, 'onHomework'>) {
  const { data, setParent } = useApp();
  const next = useDay().rows.find((r) => !r.done),
    several = (useProfiles() ?? []).length > 1;
  const handOver = () => {
    setParent(false);
    onDone();
  };
  return (
    <section className={`${shared.panel} ${shared.stack}`}>
      <h2 className={s.title}>{t.handover.title(data.profile.nickname)}</h2>
      <p>{t.handover.text}</p>
      {next && (
        <div className={s.next}>
          <p>
            <small>{t.handover.next}</small>
            <b>{next.task.text}</b>
          </p>
          <button type="button" className={shared.btn} onClick={() => onEdit(next.goal)}>
            {next.goal.placeholder && isTest(next.goal) ? t.handover.topics : t.handover.change}
          </button>
        </div>
      )}
      <button
        type="button"
        className={shared.primary}
        onClick={() => {
          handOver();
          onTour();
        }}
      >
        {t.tour.start}
      </button>
      <p className={s.lock}>
        <IconLock size={22} aria-hidden />
        {t.handover.lock}
      </p>
      {several && <p className={shared.help}>{t.handover.switch}</p>}
      <button
        type="button"
        className={shared.ghost}
        onClick={() => {
          handOver();
          void attempt(endIntro(data.profile.id, 'tour'));
        }}
      >
        {t.handover.without}
      </button>
    </section>
  );
}

/** After the set-up a parent gives the device to the child. Until then this stands in for the page of today. */
export function Handover({
  pending,
  children,
  ...actions
}: Actions & { pending: boolean; children: ReactNode }) {
  const { data, parent } = useApp();
  const [skipped, setSkipped] = useState(false);
  if (!pending || !parent) return children;
  if (!activeGoals(data).length && !skipped)
    return <FirstThing onHomework={actions.onHomework} onSkip={() => setSkipped(true)} />;
  return <Ready {...actions} />;
}
