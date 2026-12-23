import IconPlus from '@tabler/icons-react/icons/IconPlus';
import IconStarFilled from '@tabler/icons-react/icons/IconStarFilled';
import { useApp } from '../../app/context.ts';
import { fromDay } from '../../domain/dates.ts';
import { activeGoals } from '../../domain/progress.ts';
import { daysThisWeek } from '../../domain/routine.ts';
import { weekOf } from '../../domain/week.ts';
import { t } from '../../i18n/index.ts';
import { typeName } from '../Goals/GoalBanner.tsx';
import { SubjectIcon, subjectVar } from '../Icon/SubjectIcon.tsx';
import shared from '../shared.module.css';
import s from './WeekStrip.module.css';

/** Learning days, due dates and the next test of this week. Its title changes the week goal. */
export function WeekStrip({ onWeekGoal, onPlan }: { onWeekGoal: () => void; onPlan: () => void }) {
  const { data, stage, ctx, subject } = useApp();
  const { weekGoal } = data.profile,
    learnt = daysThisWeek(data.learnDays, ctx.today),
    { days, next } = weekOf(activeGoals(data), data.learnDays, ctx.today);
  return (
    <section className={s.week} aria-label={t.week.title}>
      <button type="button" className={s.title} onClick={onWeekGoal}>
        <strong>{t.week.title}</strong> <span>{t.week.learnt(learnt, weekGoal)}</span>{' '}
        <span className="sr-only">{t.week.change}</span>
      </button>
      <button type="button" className={`${shared.btn} ${s.plan}`} onClick={onPlan}>
        <IconPlus size={20} aria-hidden />
        {t.plan.add}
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
    </section>
  );
}
