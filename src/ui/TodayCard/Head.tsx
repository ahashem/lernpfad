import type { ReactNode } from 'react';
import { useApp } from '../../app/context.ts';
import { taskMinutes, type ResolvedItem } from '../../domain/today.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import s from './TodayCard.module.css';
import type { Mood } from './useDay.ts';

export function Head({
  mood,
  rows,
  children,
}: {
  mood: Mood;
  rows: readonly ResolvedItem[];
  children: ReactNode;
}) {
  const { stage } = useApp();
  const minutesOf = (r: ResolvedItem) => {
    const mock = r.goal.sections.some((x) =>
      x.steps.some((y) => y.id === r.item.stepId && y.kind === 'mock'),
    );
    return taskMinutes(r.task, mock ? stage.mockMinutes : stage.taskMinutes);
  };
  const open = rows.filter((r) => !r.done),
    minutes = open.reduce((a, r) => a + minutesOf(r), 0),
    left = t.today.left(open.length, open.length < rows.length);
  const text = {
    plan: t.today.intro(left, minutes),
    routine: left,
    done: t.today.doneText,
    off: t.today.offText,
    waiting: '',
    empty: t.today.emptyText,
  }[mood];
  return (
    <div className={s.head}>
      <h2>
        <span>{t.today[`${mood}Title`]}</span>
      </h2>
      {text && <p className={shared.help}>{text}</p>}
      {children}
    </div>
  );
}
