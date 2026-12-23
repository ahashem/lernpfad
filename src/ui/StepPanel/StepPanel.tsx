import { useApp } from '../../app/context.ts';
import { fromDay } from '../../domain/dates.ts';
import {
  activeSteps,
  activeTasks,
  complete,
  countStep,
  flatSteps,
  hasFaces,
  levelOf,
  type FlatStep,
} from '../../domain/progress.ts';
import { routineRun } from '../../domain/routine.ts';
import type { Goal, ID, Step } from '../../domain/types.ts';
import type { StepAccess } from '../../domain/unlock.ts';
import { t } from '../../i18n/index.ts';
import { subjectVar } from '../Icon/SubjectIcon.tsx';
import shared from '../shared.module.css';
import { ClosedStep } from './ClosedStep.tsx';
import { Rating } from './Rating.tsx';
import { ReadAloud } from './ReadAloud.tsx';
import { ResetStep } from './ResetStep.tsx';
import s from './StepPanel.module.css';
import { TaskList } from './TaskList.tsx';

function kicker({ section }: FlatStep): string {
  const day = section.day ? t.common.date(fromDay(section.day)) : '';
  return [activeSteps(section).length === 1 ? '' : section.title, day].filter(Boolean).join(' · ');
}
const speech = (step: Step): string =>
  [
    step.title,
    step.example,
    ...activeTasks(step).map((x) => (x.book ? `${x.book}: ${x.text}` : x.text)),
  ]
    .filter(Boolean)
    .join('. ');

function OpenStep({ goal, step }: { goal: Goal; step: Step }) {
  const { data, progress, stage, ctx } = useApp();
  const daily = goal.repeat === 'daily',
    count = countStep(progress, goal, step, ctx.today),
    started = count.done > 0 || levelOf(progress, goal.id, step.id) !== null,
    finished = goal.type === 'homework' && complete(count);
  // Chosen weekdays are a plan, and a plan counts no run.
  const counted = daily && !goal.weekdays,
    days = counted ? routineRun(goal, progress, data.ticks, ctx) : 0;
  return (
    <>
      <h3 className={s.title}>
        <span data-marker>{step.title}</span>
      </h3>
      {step.example && <p className={s.example}>{step.example}</p>}
      {step.hint && <p className={shared.help}>{t.step.hint(step.hint)}</p>}
      {step.kind === 'mock' && <p className={shared.help}>{t.step.mock(stage.mockMinutes)}</p>}
      {stage.readAloud && <ReadAloud text={speech(step)} />}
      <TaskList goal={goal} step={step} />
      {counted && <p className={s.run}>{days > 0 ? t.step.run(days) : t.step.runStart}</p>}
      {hasFaces(goal) && <Rating goalId={goal.id} stepId={step.id} />}
      {started && !daily && !finished && <ResetStep goalId={goal.id} stepId={step.id} />}
    </>
  );
}

export function StepPanel({
  goal,
  stepId,
  access,
}: {
  goal: Goal;
  stepId: ID;
  access: Map<ID, StepAccess>;
}) {
  const { subject } = useApp();
  const flat = flatSteps(goal).find((f) => f.step.id === stepId);
  if (!flat) return null;
  const look = access.get(stepId) ?? 'open',
    over = kicker(flat);
  return (
    <div className={shared.stack} style={subjectVar(subject(goal.subjectId)?.color)}>
      {over && <p className={s.kicker}>{over}</p>}
      {look === 'open' ? (
        <OpenStep goal={goal} step={flat.step} />
      ) : (
        <ClosedStep goal={goal} flat={flat} look={look} />
      )}
    </div>
  );
}
