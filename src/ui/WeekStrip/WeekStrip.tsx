import IconPlus from '@tabler/icons-react/icons/IconPlus';
import IconStarFilled from '@tabler/icons-react/icons/IconStarFilled';
import { useState } from 'react';
import { useApp } from '../../app/context.ts';
import { fromDay } from '../../domain/dates.ts';
import { t } from '../../i18n/index.ts';
import { typeName } from '../Goals/GoalBanner.tsx';
import { SubjectIcon, subjectVar } from '../Icon/SubjectIcon.tsx';
import { PlanButtonLabel } from '../Plan/PlanButtonLabel.tsx';
import shared from '../shared.module.css';
import { DayEntries } from './DayEntries.tsx';
import { useWeek } from './useWeek.ts';
import { WeekSheet } from './WeekSheet.tsx';
import s from './WeekStrip.module.css';

/**
 * Learning days, plan, due dates and the next test of this week. Its title changes the week goal.
 * On a phone a tap anywhere opens the week as a sheet.
 */
export function WeekStrip({ onWeekGoal, onPlan }: { onWeekGoal: () => void; onPlan: () => void }) {
  const { data, stage, ctx, subject } = useApp();
  const { weekGoal } = data.profile,
    { days, next, learnt } = useWeek();
  const [sheet, setSheet] = useState(false);
  return (
    <section className={s.week} aria-label={t.week.title}>
      <button type="button" className={s.title} onClick={onWeekGoal}>
        <strong>{t.week.title}</strong> <span>{t.week.learnt(learnt, weekGoal)}</span>{' '}
        <span className="sr-only">{t.week.change}</span>
      </button>
      <button type="button" className={s.open} onClick={() => setSheet(true)}>
        <span className="sr-only">
          {t.week.title} {t.week.learnt(learnt, weekGoal)}
        </span>
      </button>
      <button type="button" className={`${shared.btn} ${s.plan}`} onClick={onPlan}>
        <IconPlus size={20} aria-hidden />
        <PlanButtonLabel />
      </button>
      <ol className={s.days}>
        {days.map((d) => (
          <li key={d.day} aria-current={d.day === ctx.today ? 'date' : undefined}>
            <span className={s.name}>
              {t.common.weekday(fromDay(d.day))}{' '}
              <span className={s.number}>{fromDay(d.day).getDate()}</span>
            </span>
            <span className={s.mark} data-learnt={d.learnt || undefined}>
              {d.learnt && (
                <>
                  <IconStarFilled size={17} aria-hidden />
                  <span className="sr-only">{t.week.learntDay}</span>
                </>
              )}
            </span>
            {d.due.map((g) => (
              <span key={g.id} className={s.due} style={subjectVar(subject(g.subjectId)?.color)}>
                <span className="sr-only">{subject(g.subjectId)?.name} </span>
                <span className={s.type}>{typeName(g, stage.examWord)}</span>
              </span>
            ))}
            <div className={s.entries}>
              <DayEntries entries={d.entries} free={d.free} />
            </div>
          </li>
        ))}
      </ol>
      {next?.date && (
        <div className={s.next} style={subjectVar(subject(next.subjectId)?.color)}>
          <SubjectIcon icon={subject(next.subjectId)?.icon ?? ''} />
          <p>
            {t.week.after}
            <strong>
              {t.common.date(fromDay(next.date))}
              <br />
              {subject(next.subjectId)?.name} · {typeName(next, stage.examWord)}
            </strong>
          </p>
        </div>
      )}
      {sheet && (
        <WeekSheet
          onClose={() => setSheet(false)}
          onWeekGoal={() => {
            setSheet(false);
            onWeekGoal();
          }}
          onPlan={() => {
            setSheet(false);
            onPlan();
          }}
        />
      )}
    </section>
  );
}
