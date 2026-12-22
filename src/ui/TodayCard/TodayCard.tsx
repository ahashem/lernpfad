import IconPlus from '@tabler/icons-react/icons/IconPlus';
import { useEffect, useMemo, useRef } from 'react';
import { useApp } from '../../app/context.ts';
import { ensurePlan, swapTask } from '../../db/actions.ts';
import { diffDays } from '../../domain/dates.ts';
import { countGoal, isOver, isTest, taskKey } from '../../domain/progress.ts';
import { loadOf, resolvePlan, taskMinutes, type ResolvedItem } from '../../domain/today.ts';
import type { ID, PlanItem } from '../../domain/types.ts';
import { isGoalLocked } from '../../domain/unlock.ts';
import { t } from '../../i18n/index.ts';
import { Bar } from '../Bar/Bar.tsx';
import { SubjectIcon, subjectVar } from '../Icon/SubjectIcon.tsx';
import shared from '../shared.module.css';
import { Routines } from './Routines.tsx';
import s from './TodayCard.module.css';
import { TodayItem } from './TodayItem.tsx';

export function TodayCard({
  onShow,
  onHomework,
}: {
  onShow: (goalId: ID, stepId?: ID) => void;
  onHomework: () => void;
}) {
  const { data, progress, stage, ctx, subject, attempt, toast, canEdit } = useApp();
  const { profile, goals } = data,
    today = ctx.today;
  const free = loadOf(data, today) === 0;
  const plan = data.plans.find((p) => p.day === today);
  const items = useMemo(
    () => (free ? [] : resolvePlan(data, plan?.items ?? [], today, progress)),
    [free, data, plan, today, progress],
  );
  const shown = useRef<PlanItem[]>([]);
  useEffect(() => {
    if (!free && items.length === 0) void attempt(ensurePlan(profile.id, today));
  }, [free, items.length, data.goals, today, profile.id, attempt]);

  const minutesOf = (r: ResolvedItem) => {
    const mock = r.goal.sections.some((x) =>
      x.steps.some((y) => y.id === r.item.stepId && y.kind === 'mock'),
    );
    return taskMinutes(r.task, mock ? stage.mockMinutes : stage.taskMinutes);
  };
  const open = items.filter((i) => !i.done),
    finished = items.length > 0 && open.length === 0;
  const mood = finished ? 'done' : items.length ? 'plan' : free ? 'off' : 'empty',
    minutes = open.reduce((a, r) => a + minutesOf(r), 0);
  const tests = goals.filter(
    (g) => isTest(g) && g.date && !isOver(g, today) && !isGoalLocked(g, today),
  );
  const way = tests
    .map((g) => countGoal(progress, g, today))
    .reduce((a, c) => ({ done: a.done + c.done, total: a.total + c.total }), { done: 0, total: 0 });
  const next = tests[0];
  const swap = async (r: ResolvedItem) => {
    shown.current.push(r.item);
    if ((await attempt(swapTask(profile.id, today, r.item, shown.current))) === false)
      toast(t.today.noSwap);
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
        {way.total > 0 && (
          <div className={s.way}>
            <span aria-hidden="true">{t.today.way}</span>
            <Bar done={way.done} total={way.total} label={t.today.wayLabel(way.done, way.total)} />
          </div>
        )}
        {next && (
          <button
            type="button"
            className={s.next}
            style={subjectVar(subject(next.subjectId)?.color)}
            onClick={() => onShow(next.id)}
          >
            <SubjectIcon icon={subject(next.subjectId)?.icon ?? ''} />
            {t.today.nextTest(next.title, t.time.left(diffDays(today, next.date!)))}
          </button>
        )}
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
      <div className={s.right}>
        {items.length > 0 && (
          <ol className={s.list}>
            {items.map((r) => (
              <TodayItem
                key={taskKey(r.item.goalId, r.item.stepId, r.item.taskId)}
                entry={r}
                onShow={() => onShow(r.goal.id, r.item.stepId)}
                onSwap={() => void swap(r)}
              />
            ))}
          </ol>
        )}
        <Routines onShow={onShow} />
      </div>
    </section>
  );
}
