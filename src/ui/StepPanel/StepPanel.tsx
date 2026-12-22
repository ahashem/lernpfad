import IconCheck from '@tabler/icons-react/icons/IconCheck';
import IconPlayerStop from '@tabler/icons-react/icons/IconPlayerStop';
import IconVolume from '@tabler/icons-react/icons/IconVolume';
import { useEffect, useState } from 'react';
import { useApp } from '../../app/context.ts';
import { firstTap } from '../../app/hooks.ts';
import { addRating, openSection, resetStep, setTick } from '../../db/actions.ts';
import { fromDay } from '../../domain/dates.ts';
import {
  activeTasks,
  complete,
  countStep,
  flatSteps,
  hasFaces,
  isTicked,
  levelOf,
} from '../../domain/progress.ts';
import { routineRun } from '../../domain/routine.ts';
import type { Goal, ID, Level, Task } from '../../domain/types.ts';
import type { StepAccess } from '../../domain/unlock.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import { Face } from '../Face/Face.tsx';
import { subjectVar } from '../Icon/SubjectIcon.tsx';
import shared from '../shared.module.css';
import s from './StepPanel.module.css';
import { useVoice } from './useVoice.ts';

const LEVELS: readonly Level[] = [4, 3, 2, 1];

export function StepPanel({
  goal,
  stepId,
  access,
}: {
  goal: Goal;
  stepId: ID;
  access: Map<ID, StepAccess>;
}) {
  const { data, progress, stage, ctx, run, attempt, subject } = useApp();
  const [ask, setAsk] = useState<'super' | 'reset' | null>(null);
  const voice = useVoice(stage.readAloud);
  useEffect(() => voice.stop, [stepId]); // eslint-disable-line
  const flat = flatSteps(goal).find((f) => f.step.id === stepId);
  if (!flat) return <p className={shared.help}>{t.step.pick}</p>;
  const { section, step } = flat,
    look = access.get(stepId) ?? 'open',
    pid = data.profile.id;
  const day = section.day ? t.common.date(fromDay(section.day)) : '';
  const single = section.steps.filter((x) => !x.archived).length === 1;
  const kicker = [single ? '' : section.title, day].filter(Boolean).join(' · ');
  const color = subjectVar(subject(goal.subjectId)?.color);
  const head = <>{kicker && <p className={s.kicker}>{kicker}</p>}</>;

  if (look !== 'open') {
    const why =
      look === 'notyet'
        ? t.map.notyetText
        : goal.startsOn && goal.startsOn > ctx.today
          ? t.goals.lockedStart(t.common.date(fromDay(goal.startsOn)))
          : goal.date
            ? t.goals.lockedDate
            : t.goals.lockedNoDate;
    return (
      <div className={shared.stack} style={color}>
        {head}
        <h3 className={s.title}>
          <span data-marker>{step.hidden ? t.map.secret : step.title}</span>
        </h3>
        <p>{why}</p>
        {look === 'notyet' && (
          <button
            type="button"
            className={shared.primary}
            onClick={() => void attempt(openSection(pid, goal.id, section.id))}
          >
            {t.map.openAnyway}
          </button>
        )}
      </div>
    );
  }
  const tasks = activeTasks(step),
    count = countStep(progress, goal, step, ctx.today),
    level = levelOf(progress, goal.id, stepId);
  const rate = (l: Level, proof: boolean) => {
    setAsk(null);
    void run(addRating(pid, ctx, goal.id, stepId, l, proof));
  };
  const run7 = goal.repeat === 'daily' ? routineRun(goal, progress, data.ticks, ctx) : 0;
  const full = (x: Task) => (x.book ? `${x.book}: ${x.text}` : x.text);
  const speech = [step.title, step.example, ...tasks.map(full)].filter(Boolean).join('. ');
  return (
    <div className={shared.stack} style={color}>
      {head}
      <h3 className={s.title}>
        <span data-marker>{step.title}</span>
      </h3>
      {step.example && <p className={s.example}>{step.example}</p>}
      {step.hint && <p className={shared.help}>{t.step.hint(step.hint)}</p>}
      {step.kind === 'mock' && goal.type !== 'homework' && (
        <p className={shared.help}>{t.step.mock(stage.mockMinutes)}</p>
      )}
      {voice.available && (
        <button
          type="button"
          className={shared.btn}
          onClick={() => (voice.speaking ? voice.stop() : voice.speak(speech))}
        >
          {voice.speaking ? (
            <IconPlayerStop size={22} aria-hidden />
          ) : (
            <IconVolume size={22} aria-hidden />
          )}
          {voice.speaking ? t.step.stopRead : t.step.read}
        </button>
      )}
      {tasks.length > 0 ? (
        <section className={s.tasks} aria-label={t.step.tasks}>
          <h4>
            {t.step.tasks} <span>{t.common.of(count.done, count.total)}</span>
          </h4>
          <span className={shared.bar} aria-hidden="true">
            <span
              style={{
                inlineSize: `${(count.done / count.total) * 100}%`,
                background: 'var(--c-success)',
              }}
            />
          </span>
          <ul>
            {tasks.map((x) => {
              const on = isTicked(progress, goal, stepId, x.id, ctx.today),
                ref = { goalId: goal.id, stepId, taskId: x.id };
              return (
                <li key={x.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    className={s.task}
                    onClick={() => {
                      if (firstTap(Object.values(ref).join('/')))
                        void run(setTick(pid, ctx, ref, !on));
                    }}
                  >
                    <span className={s.box}>
                      {on && <IconCheck size={20} stroke={3.5} aria-hidden />}
                    </span>
                    <span>
                      {x.book && <small>{x.book}</small>}
                      <span className={s.text}>{x.text}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : (
        <p className={shared.help}>{t.step.noTasks}</p>
      )}
      {goal.repeat === 'daily' && (
        <p className={s.run}>{run7 > 0 ? t.step.run(run7) : t.step.runStart}</p>
      )}
      {hasFaces(goal) && (
        <section aria-label={t.step.howSafe}>
          <h4>{t.step.howSafe}</h4>
          <div className={s.faces}>
            {LEVELS.map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={level === l}
                onClick={() =>
                  l === 4 && level !== 4 ? setAsk('super') : level !== l && rate(l, false)
                }
              >
                <Face level={l} />
                <span>{t.level[l]}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      {(count.done > 0 || level) &&
        goal.repeat !== 'daily' &&
        !(complete(count) && goal.type === 'homework') && (
          <button
            type="button"
            className={`${shared.ghost} ${s.reset}`}
            onClick={() => setAsk('reset')}
          >
            {t.step.reset}
          </button>
        )}
      {ask === 'super' && (
        <Dialog title={t.step.superTitle} centered onClose={() => setAsk(null)}>
          <Face level={4} size={72} />
          <p>{t.step.superAsk}</p>
          <div className={shared.row}>
            <button type="button" className={shared.primary} onClick={() => rate(4, true)}>
              {t.step.superYes}
            </button>
            <button type="button" className={shared.btn} onClick={() => rate(3, false)}>
              {t.step.superNo}
            </button>
          </div>
        </Dialog>
      )}
      {ask === 'reset' && (
        <Dialog title={t.step.reset} centered onClose={() => setAsk(null)}>
          <p>{t.step.resetAsk}</p>
          <div className={shared.row}>
            <button type="button" className={shared.btn} onClick={() => setAsk(null)}>
              {t.common.cancel}
            </button>
            <button
              type="button"
              className={shared.primary}
              onClick={() => {
                setAsk(null);
                void attempt(resetStep(goal.id, stepId));
              }}
            >
              {t.step.reset}
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
