import IconCheck from '@tabler/icons-react/icons/IconCheck';
import IconChevronDown from '@tabler/icons-react/icons/IconChevronDown';
import type { ReactNode } from 'react';
import { useApp } from '../../app/context.ts';
import { addDays, fromDay } from '../../domain/dates.ts';
import { nextTaskDay } from '../../domain/today.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import { Note } from '../Note/Note.tsx';
import { WordArt } from '../WordArt/WordArt.tsx';
import s from './TodayCard.module.css';

/** The finished day: the motto, large. The header already reads it out. A wrong tick is taken back behind the count. */
export function DoneDay({ count, children }: { count: number; children: ReactNode }) {
  const { data, stage, ctx, calendar } = useApp();
  const next = nextTaskDay(data, calendar.ranges, ctx.today);
  return (
    <div className={s.done}>
      {stage.header === 'art' ? (
        <WordArt text={data.profile.motto} big />
      ) : (
        <p className={s.motto} aria-hidden>
          {data.profile.motto}
        </p>
      )}
      <h2>{t.today.doneTitle}</h2>
      <p className={shared.help}>{t.today.doneText}</p>
      <Note
        part="day"
        text={t.tour.day(
          stage.tour,
          next === undefined
            ? undefined
            : { date: fromDay(next), tomorrow: next === addDays(ctx.today, 1) },
        )}
      />
      {count > 0 && (
        <details className={s.finished}>
          <summary className={s.count}>
            <IconCheck size={22} stroke={3} aria-hidden />
            {t.today.doneCount(count)}
            <IconChevronDown size={20} aria-hidden />
          </summary>
          {children}
        </details>
      )}
    </div>
  );
}
