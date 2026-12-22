import IconArrowsExchange from '@tabler/icons-react/icons/IconArrowsExchange';
import IconCheck from '@tabler/icons-react/icons/IconCheck';
import { useApp } from '../../app/context.ts';
import { firstTap } from '../../app/hooks.ts';
import { setTick } from '../../db/actions.ts';
import { taskKey } from '../../domain/progress.ts';
import type { ResolvedItem } from '../../domain/today.ts';
import { XP_PER_TICK } from '../../domain/xp.ts';
import { t } from '../../i18n/index.ts';
import { SubjectIcon, subjectVar } from '../Icon/SubjectIcon.tsx';
import s from './TodayCard.module.css';

export function TodayItem({
  entry: { item, goal, task, stepTitle, done },
  onShow,
  onSwap,
}: {
  entry: ResolvedItem;
  onShow: () => void;
  onSwap: () => void;
}) {
  const { data, ctx, subject, run } = useApp();
  const sub = subject(goal.subjectId),
    text = task.book ? `${task.book}: ${task.text}` : task.text;
  const tick = () => {
    if (firstTap(taskKey(item.goalId, item.stepId, item.taskId)))
      void run(
        setTick(data.profile.id, ctx, item, !done),
        done ? undefined : t.step.plusXp(XP_PER_TICK),
      );
  };
  return (
    <li className={s.item} style={subjectVar(sub?.color)} data-done={done || undefined}>
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={text}
        className={s.check}
        onClick={tick}
      >
        <span>{done && <IconCheck size={22} stroke={3.5} aria-hidden />}</span>
      </button>
      <button type="button" className={s.go} onClick={onShow}>
        <SubjectIcon icon={sub?.icon ?? ''} />
        <span>
          {text !== stepTitle && <small>{stepTitle}</small>}
          <b>{text}</b>
        </span>
      </button>
      {!done && (
        <button
          type="button"
          className={s.swap}
          title={t.today.swap}
          aria-label={t.today.swapLabel(text)}
          onClick={onSwap}
        >
          <IconArrowsExchange size={22} aria-hidden />
        </button>
      )}
    </li>
  );
}
