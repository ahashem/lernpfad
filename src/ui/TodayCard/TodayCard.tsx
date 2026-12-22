import IconArrowsExchange from '@tabler/icons-react/icons/IconArrowsExchange';
import IconCheck from '@tabler/icons-react/icons/IconCheck';
import IconPlus from '@tabler/icons-react/icons/IconPlus';
import { useEffect, useMemo, useRef } from 'react';
import { firstTap } from '../../app/hooks.ts';
import { useApp } from '../../app/context.ts';
import { ensurePlan, setTick, swapTask } from '../../db/actions.ts';
import { diffDays } from '../../domain/dates.ts';
import { complete, countGoal, isOver, isTest } from '../../domain/progress.ts';
import { loadOf, resolvePlan, taskMinutes, type ResolvedItem } from '../../domain/today.ts';
import type { ID, PlanItem } from '../../domain/types.ts';
import { isGoalLocked } from '../../domain/unlock.ts';
import { t } from '../../i18n/index.ts';
import { SubjectIcon, subjectVar } from '../Icon/SubjectIcon.tsx';
import shared from '../shared.module.css';
import s from './TodayCard.module.css';

export function TodayCard({
  onShow,
  onHomework,
}: {
  onShow: (goalId: ID, stepId?: ID) => void;
  onHomework: () => void;
}) {
  const { data, progress, stage, ctx, subject, run, attempt, toast, canEdit } = useApp();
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
  }, [free, items.length, data.goals, today, profile.id]); // eslint-disable-line

  const minutesOf = (r: ResolvedItem) => {
    const mock = r.goal.sections.some((x) =>
      x.steps.some((y) => y.id === r.item.stepId && y.kind === 'mock'),
    );
    return taskMinutes(r.task, mock ? stage.mockMinutes : stage.taskMinutes);
  };
  const open = items.filter((i) => !i.done),
    finished = items.length > 0 && open.length === 0;
  const tests = goals.filter(
    (g) => isTest(g) && g.date && !isOver(g, today) && !isGoalLocked(g, today),
  );
  const way = tests
    .map((g) => countGoal(progress, g, today))
    .reduce((a, c) => ({ done: a.done + c.done, total: a.total + c.total }), { done: 0, total: 0 });
  const next = tests[0];
  const routines = goals.filter(
    (g) => g.repeat === 'daily' && !isOver(g, today) && !isGoalLocked(g, today),
  );

  const swap = async (r: ResolvedItem) => {
    shown.current.push(r.item);
    if ((await attempt(swapTask(profile.id, today, r.item, shown.current))) === false)
      toast(t.today.noSwap);
  };
  const style = (id: ID) => subjectVar(subject(id)?.color);
  return (
    <section className={s.card} data-finished={finished || undefined} aria-label={t.today.region}>
      <div className={s.head}>
        <h2>
          <span>
            {finished ? t.today.doneTitle : items.length ? t.today.title : t.today.freeTitle}
          </span>
        </h2>
        <p className={shared.help}>
          {finished
            ? t.today.doneText
            : items.length
              ? t.today.intro(
                  items.length,
                  open.reduce((a, r) => a + minutesOf(r), 0),
                  true,
                )
              : free
                ? t.today.dayOff
                : t.today.freeText}
        </p>
        {way.total > 0 && (
          <div className={s.way}>
            <span aria-hidden="true">{t.today.way}</span>
            <span
              className={shared.bar}
              role="progressbar"
              aria-label={t.today.wayLabel(way.done, way.total)}
              aria-valuemin={0}
              aria-valuemax={way.total}
              aria-valuenow={way.done}
            >
              <span
                style={{
                  inlineSize: `${(way.done / way.total) * 100}%`,
                  background: 'var(--c-success)',
                }}
              />
            </span>
          </div>
        )}
        {next && (
          <button
            type="button"
            className={s.next}
            style={style(next.subjectId)}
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
            {items.map((r) => {
              const text = r.task.book ? `${r.task.book}: ${r.task.text}` : r.task.text;
              const key = `${r.item.goalId}/${r.item.stepId}/${r.item.taskId}`;
              return (
                <li
                  key={key}
                  className={s.item}
                  style={style(r.goal.subjectId)}
                  data-done={r.done || undefined}
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={r.done}
                    aria-label={text}
                    className={s.check}
                    onClick={() => {
                      if (firstTap(key)) void run(setTick(profile.id, ctx, r.item, !r.done));
                    }}
                  >
                    <span>{r.done && <IconCheck size={22} stroke={3.5} aria-hidden />}</span>
                  </button>
                  <button
                    type="button"
                    className={s.go}
                    onClick={() => onShow(r.goal.id, r.item.stepId)}
                  >
                    <SubjectIcon icon={subject(r.goal.subjectId)?.icon ?? ''} />
                    <span>
                      {text !== r.stepTitle && <small>{r.stepTitle}</small>}
                      <b>{text}</b>
                    </span>
                  </button>
                  {!r.done && (
                    <button
                      type="button"
                      className={s.swap}
                      title={t.today.swap}
                      aria-label={t.today.swapLabel(text)}
                      onClick={() => void swap(r)}
                    >
                      <IconArrowsExchange size={22} aria-hidden />
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        )}
        {routines.length > 0 && (
          <div className={s.routines}>
            <span>{t.today.routines}</span>
            {routines.map((g) => {
              const c = countGoal(progress, g, today),
                sub = subject(g.subjectId);
              return (
                <button
                  key={g.id}
                  type="button"
                  className={shared.chip}
                  data-full={complete(c) || undefined}
                  style={style(g.subjectId)}
                  onClick={() => onShow(g.id)}
                >
                  <SubjectIcon icon={sub?.icon ?? ''} />
                  {sub?.name}{' '}
                  <b>
                    {c.done}/{c.total}
                  </b>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
