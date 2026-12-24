import IconPlus from '@tabler/icons-react/icons/IconPlus';
import { useEffect, useRef, useState } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt, toast } from '../../app/feedback.ts';
import { ensurePlan, swapTask } from '../../db/actions.ts';
import { activeGoals, hasFaces, taskKey } from '../../domain/progress.ts';
import { sameItem, type ResolvedItem } from '../../domain/today.ts';
import type { ID, PlanItem } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import { DoneDay } from './DoneDay.tsx';
import { FirstDay } from './FirstDay.tsx';
import { NowCard } from './NowCard.tsx';
import { Head } from './Head.tsx';
import { Routines } from './Routines.tsx';
import s from './TodayCard.module.css';
import { TodayItem } from './TodayItem.tsx';
import { WaitingHomework } from './WaitingHomework.tsx';
import { useDay } from './useDay.ts';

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
  const { data, ctx } = useApp();
  const { profile } = data,
    today = ctx.today;
  const { free, items, mood, rows, waiting } = useDay(),
    finished = mood === 'done';
  const shown = useRef<PlanItem[]>([]);
  const [ticked, setTicked] = useState<PlanItem | null>(null);
  useEffect(() => {
    if (!free && items.length === 0) void attempt(ensurePlan(profile.id, today));
  }, [free, items.length, data.goals, today, profile.id]);

  if (!activeGoals(data).length)
    return <FirstDay onHomework={onHomework} onTest={onTest} onRoutine={onRoutine} />;

  const asked = items.find((r) => r.done && ticked && sameItem(r.item, ticked));
  const now = asked && hasFaces(asked.goal) ? asked : rows.find((r) => !r.done);
  const swap = async (r: ResolvedItem) => {
    shown.current.push(r.item);
    if (!(await swapTask(profile.id, today, r.item, shown.current))) toast(t.today.noSwap);
  };
  const show = (r: ResolvedItem) => onShow(r.goal.id, r.item.stepId);
  // The last task may still wait for its face. The day is celebrated after that.
  const celebrating = finished && !now;
  const homework = (
    <button
      type="button"
      className={`${shared.btn} ${s.homework}`}
      data-tour="homework"
      onClick={onHomework}
    >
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
    <section
      className={s.card}
      data-tour="today"
      data-finished={finished || undefined}
      aria-label={t.today.region}
    >
      {celebrating ? (
        <DoneDay count={items.length}>{list(items)}</DoneDay>
      ) : (
        <Head mood={mood} rows={rows}>
          {homework}
        </Head>
      )}
      {!celebrating && list(items.filter((r) => r.done && r !== now))}
      {waiting && <WaitingHomework goal={waiting} />}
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
      {list(items.filter((r) => !r.done && r !== now))}
      <Routines now={now} onShow={onShow} />
      <div className={s.more}>
        {!finished && !free && <Replan onReplan={() => (shown.current = [])} />}
        {celebrating && homework}
      </div>
    </section>
  );
}
