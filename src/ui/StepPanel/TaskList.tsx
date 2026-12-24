import IconCheck from '@tabler/icons-react/icons/IconCheck';
import { useApp } from '../../app/context.ts';
import { firstTap } from '../../app/hooks.ts';
import { setTick } from '../../db/actions.ts';
import { activeTasks, countStep, isTicked, taskKey } from '../../domain/progress.ts';
import { xpOfNextTick } from '../../domain/xp.ts';
import type { Goal, Step } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Bar } from '../Bar/Bar.tsx';
import shared from '../shared.module.css';
import s from './StepPanel.module.css';

export function TaskList({ goal, step }: { goal: Goal; step: Step }) {
  const { data, progress, ctx, run } = useApp();
  const count = countStep(progress, goal, step, ctx.today);
  if (count.total === 0) return <p className={shared.help}>{t.step.noTasks}</p>;
  return (
    <section className={s.tasks} aria-label={t.step.tasks}>
      <h4>
        {t.step.tasks} <span>{t.common.of(count.done, count.total)}</span>
      </h4>
      <Bar done={count.done} total={count.total} />
      <ul>
        {activeTasks(step).map((x) => {
          const key = taskKey(goal.id, step.id, x.id),
            on = isTicked(progress, goal, key, ctx.today);
          return (
            <li key={x.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                className={s.task}
                onClick={() => {
                  if (firstTap(key)) {
                    const ref = { goalId: goal.id, stepId: step.id, taskId: x.id };
                    const xp = on ? 0 : xpOfNextTick(data, goal.id, ctx.today);
                    void run(
                      setTick(data.profile.id, ctx, ref, !on),
                      xp ? t.step.plusXp(xp) : undefined,
                    );
                  }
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
  );
}
