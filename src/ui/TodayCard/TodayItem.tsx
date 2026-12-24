import IconCheck from '@tabler/icons-react/icons/IconCheck';
import type { ResolvedItem } from '../../domain/today.ts';
import type { PlanItem } from '../../domain/types.ts';
import { SubjectIcon, subjectVar } from '../Icon/SubjectIcon.tsx';
import { useTask } from './task.ts';
import s from './TodayCard.module.css';

/** A task of the day as one row. */
export function TodayItem({
  entry,
  onShow,
  onTicked,
}: {
  entry: ResolvedItem;
  onShow: () => void;
  onTicked: (item: PlanItem) => void;
}) {
  const { sub, text, context, when, tick } = useTask(entry, onTicked);
  return (
    <li className={s.item} style={subjectVar(sub?.color)} data-done={entry.done || undefined}>
      <button
        type="button"
        role="checkbox"
        aria-checked={entry.done}
        aria-label={text}
        className={s.check}
        onClick={tick}
      >
        <span>{entry.done && <IconCheck size={22} stroke={3.5} aria-hidden />}</span>
      </button>
      <button type="button" className={s.go} onClick={onShow}>
        <SubjectIcon icon={sub?.icon ?? ''} />
        <span>
          <b>{text}</b>
          {!entry.done && <small>{[context.at(-1), when].filter(Boolean).join(', ')}</small>}
        </span>
      </button>
    </li>
  );
}
