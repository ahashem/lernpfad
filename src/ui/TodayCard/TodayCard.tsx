import IconPlus from '@tabler/icons-react/icons/IconPlus';
import { useEffect, useRef } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt, toast } from '../../app/feedback.ts';
import { ensurePlan, swapTask } from '../../db/actions.ts';
import { complete, taskKey } from '../../domain/progress.ts';
import { loadOf, resolvePlan, taskMinutes, type ResolvedItem } from '../../domain/today.ts';
import type { ID, PlanItem } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import { NextTest } from './NextTest.tsx';
import { dailyRoutines, Routines } from './Routines.tsx';
import s from './TodayCard.module.css';
import { TodayItem } from './TodayItem.tsx';

/** Without tasks for today, the daily routines are what there is to do. */
function moodOf(tasks: readonly boolean[], routines: readonly boolean[], free: boolean) {
  if (tasks.length) return tasks.every(Boolean) ? 'done' : 'plan';
  if (free) return 'off';
  if (routines.length) return routines.every(Boolean) ? 'done' : 'routine';
  return 'empty';
}

export function TodayCard({
  onShow,
  onHomework,
}: {
  onShow: (goalId: ID, stepId?: ID) => void;
  onHomework: () => void;
}) {
  const { data, progress, stage, ctx, canEdit } = useApp();
  const { profile, goals } = data,
    today = ctx.today;
  const free = loadOf(data, today) === 0;
  const plan = data.plans.find((p) => p.day === today);
  const items = free ? [] : resolvePlan(data, plan?.items ?? [], today, progress);
  const shown = useRef<PlanItem[]>([]);
  useEffect(() => {
    if (!free && items.length === 0) void attempt(ensurePlan(profile.id, today));
  }, [free, items.length, data.goals, today, profile.id]);

  const minutesOf = (r: ResolvedItem) => {
    const mock = r.goal.sections.some((x) =>
      x.steps.some((y) => y.id === r.item.stepId && y.kind === 'mock'),
    );
    return taskMinutes(r.task, mock ? stage.mockMinutes : stage.taskMinutes);
  };
  const open = items.filter((i) => !i.done),
    minutes = open.reduce((a, r) => a + minutesOf(r), 0);
  const routines = dailyRoutines(data, progress, today).map((r) => complete(r.count));
  const mood = moodOf(
      items.map((r) => r.done),
      routines,
      free,
    ),
    finished = mood === 'done';
  const swap = async (r: ResolvedItem) => {
    shown.current.push(r.item);
    if (!(await swapTask(profile.id, today, r.item, shown.current))) toast(t.today.noSwap);
  };
  return (
    <section className={s.card} data-finished={finished || undefined} aria-label={t.today.region}>
      <div className={s.head}>
        <h2>
          <span>{t.today[`${mood}Title`]}</span>
        </h2>
        <p className={shared.help}>
          {mood === 'plan' ? t.today.intro(items.length, minutes) : t.today[`${mood}Text`]}
        </p>
      </div>
      <div className={s.tasks}>
        {items.length > 0 && (
          <ol className={s.list}>
            {items.map((r) => (
              <TodayItem
                key={taskKey(r.item.goalId, r.item.stepId, r.item.taskId)}
                entry={r}
                onShow={() => onShow(r.goal.id, r.item.stepId)}
                onSwap={() => void attempt(swap(r))}
              />
            ))}
          </ol>
        )}
        <Routines onShow={onShow} />
      </div>
      <div className={s.more}>
        <NextTest onShow={onShow} />
        <button type="button" className={shared.btn} onClick={onHomework}>
          <IconPlus size={20} aria-hidden />
          {t.homework.add}
        </button>
        {canEdit && goals.length > 0 && !finished && !free && (
          <button
            type="button"
            className={shared.ghost}
            onClick={() => {
              shown.current = [];
              void attempt(ensurePlan(profile.id, today, true));
            }}
          >
            {t.today.replan}
          </button>
        )}
      </div>
    </section>
  );
}
