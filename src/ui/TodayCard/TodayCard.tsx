import IconPlus from '@tabler/icons-react/icons/IconPlus';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt, toast } from '../../app/feedback.ts';
import { ensurePlan, swapTask } from '../../db/actions.ts';
import { activeGoals, complete, hasFaces, taskKey } from '../../domain/progress.ts';
import {
  loadOf,
  resolvePlan,
  sameItem,
  taskMinutes,
  type ResolvedItem,
} from '../../domain/today.ts';
import type { ID, PlanItem } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import { DoneDay } from './DoneDay.tsx';
import { FirstDay } from './FirstDay.tsx';
import { NowCard } from './NowCard.tsx';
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

/** A parent throws away today's tasks and lets the app pick again. */
function Replan({ onReplan }: { onReplan: () => void }) {
  const { data, ctx, canEdit } = useApp();
  if (!canEdit || data.goals.length === 0) return null;
  return (
    <button
      type="button"
      className={shared.ghost}
      onClick={() => {
        onReplan();
        void attempt(ensurePlan(data.profile.id, ctx.today, true));
      }}
    >
      {t.today.replan}
    </button>
  );
}

function Head({
  mood,
  intro,
  children,
}: {
  mood: ReturnType<typeof moodOf>;
  intro: string;
  children: ReactNode;
}) {
  return (
    <div className={s.head}>
      <h2>
        <span>{t.today[`${mood}Title`]}</span>
      </h2>
      <p className={shared.help}>{mood === 'plan' ? intro : t.today[`${mood}Text`]}</p>
      {children}
    </div>
  );
}

const keyOf = ({ item }: ResolvedItem) => taskKey(item.goalId, item.stepId, item.taskId);

export function TodayCard({
  onShow,
  onHomework,
  onTest,
  onRoutine,
}: {
  onShow: (goalId: ID, stepId?: ID) => void;
  onHomework: () => void;
  onTest: () => void;
  onRoutine: () => void;
}) {
  const { data, progress, stage, ctx, calendar } = useApp();
  const { profile } = data,
    today = ctx.today;
  const free = loadOf(data, today) === 0;
  const plan = data.plans.find((p) => p.day === today);
  const items = free ? [] : resolvePlan(data, plan?.items ?? [], today, progress);
  const shown = useRef<PlanItem[]>([]);
  const [ticked, setTicked] = useState<PlanItem | null>(null);
  useEffect(() => {
    if (!free && items.length === 0) void attempt(ensurePlan(profile.id, today));
  }, [free, items.length, data.goals, today, profile.id]);

  if (!activeGoals(data).length)
    return <FirstDay onHomework={onHomework} onTest={onTest} onRoutine={onRoutine} />;

  const minutesOf = (r: ResolvedItem) => {
    const mock = r.goal.sections.some((x) =>
      x.steps.some((y) => y.id === r.item.stepId && y.kind === 'mock'),
    );
    return taskMinutes(r.task, mock ? stage.mockMinutes : stage.taskMinutes);
  };
  const open = items.filter((i) => !i.done),
    minutes = open.reduce((a, r) => a + minutesOf(r), 0);
  const routines = dailyRoutines(data, progress, calendar.ranges, today).map((r) =>
    complete(r.count),
  );
  const mood = moodOf(
      items.map((r) => r.done),
      routines,
      free,
    ),
    finished = mood === 'done';
  const asked = items.find((r) => r.done && ticked && sameItem(r.item, ticked));
  const now = asked && hasFaces(asked.goal) ? asked : open[0];
  const swap = async (r: ResolvedItem) => {
    shown.current.push(r.item);
    if (!(await swapTask(profile.id, today, r.item, shown.current))) toast(t.today.noSwap);
  };
  const intro = t.today.intro(open.length, open.length < items.length, minutes);
  const show = (r: ResolvedItem) => onShow(r.goal.id, r.item.stepId);
  // The last task may still wait for its face. The day is celebrated after that.
  const celebrating = finished && !now;
  const homework = (
    <button type="button" className={`${shared.btn} ${s.homework}`} onClick={onHomework}>
      <IconPlus size={20} aria-hidden />
      {t.homework.add}
    </button>
  );
  const list = (rows: ResolvedItem[]) =>
    rows.length > 0 && (
      <ol className={s.list}>
        {rows.map((r) => (
          <TodayItem key={keyOf(r)} entry={r} onShow={() => show(r)} onTicked={setTicked} />
        ))}
      </ol>
    );
  return (
    <section className={s.card} data-finished={finished || undefined} aria-label={t.today.region}>
      {celebrating ? (
        <DoneDay count={items.length}>{list(items)}</DoneDay>
      ) : (
        <Head mood={mood} intro={intro}>
          {homework}
        </Head>
      )}
      {!celebrating && list(items.filter((r) => r.done && r !== now))}
      {now && (
        <NowCard
          key={keyOf(now)}
          entry={now}
          onShow={() => show(now)}
          onSwap={() => void attempt(swap(now))}
          onTicked={setTicked}
          onRated={() => setTicked(null)}
        />
      )}
      {list(open.filter((r) => r !== now))}
      <Routines onShow={onShow} />
      <div className={s.more}>
        {!finished && !free && <Replan onReplan={() => (shown.current = [])} />}
        {celebrating && homework}
      </div>
    </section>
  );
}
