import IconPlus from '@tabler/icons-react/icons/IconPlus';
import IconStarFilled from '@tabler/icons-react/icons/IconStarFilled';
import { useApp } from '../../app/context.ts';
import { fromDay } from '../../domain/dates.ts';
import { layoutPath } from '../../domain/pathmap.ts';
import { foldDay } from '../../domain/week.ts';
import { t } from '../../i18n/index.ts';
import { typeName } from '../Goals/GoalBanner.tsx';
import { subjectVar } from '../Icon/SubjectIcon.tsx';
import map from '../PathMap/PathMap.module.css';
import { Ground, Summit } from '../PathMap/PathMap.tsx';
import { PlanOffer } from '../PlanOffer/PlanOffer.tsx';
import { useWidth } from '../PathMap/useWidth.ts';
import { PlanButtonLabel } from '../Plan/PlanButtonLabel.tsx';
import shared from '../shared.module.css';
import { DayEntries } from './DayEntries.tsx';
import { useWeek } from './useWeek.ts';
import s from './WeekPath.module.css';

/** About one line of an entry under a stop. A folded routine adds its count and frame to its title. */
const LINE = { chars: 18, height: 18, fold: 2 };

/** The week as a way of seven days, shown where the path of a test would be. */
export function WeekPath({ onWeekGoal, onPlan }: { onWeekGoal: () => void; onPlan: () => void }) {
  const { data, stage, ctx, subject } = useApp();
  const [ref, width] = useWidth();
  const { weekGoal } = data.profile,
    { days, learnt } = useWeek();
  // The rows grow with the longest day, so that names never run into the next stop.
  const lines = Math.max(
    ...days.map((d) =>
      foldDay(d.entries).reduce(
        (a, e) =>
          a +
          ('entries' in e
            ? LINE.fold + Math.ceil(e.title.length / LINE.chars)
            : Math.ceil(e.text.length / LINE.chars)),
        0,
      ),
    ),
  );
  const layout = layoutPath(width || 800, days.length, stage.rowH + lines * LINE.height),
    summit = layout.pos[days.length]!,
    won = learnt >= weekGoal;
  return (
    <section className={s.week} data-tour="week" aria-label={t.week.own}>
      <div className={s.head}>
        <div>
          <h2>{t.week.own}</h2>
          <p>{learnt ? t.week.learnt(learnt, weekGoal) : t.week.goal(weekGoal)}</p>
        </div>
        <div className={shared.row}>
          <button type="button" className={shared.btn} onClick={onWeekGoal}>
            {t.week.goalButton}
          </button>
          <button type="button" className={shared.primary} onClick={onPlan}>
            <IconPlus size={20} aria-hidden />
            <PlanButtonLabel />
          </button>
        </div>
      </div>
      <PlanOffer />
      <div
        ref={ref}
        className={map.map}
        style={{ ...subjectVar(undefined), blockSize: layout.height }}
      >
        {width > 0 && (
          <>
            <Ground
              width={width}
              layout={layout}
              walked={(i) => !!days[i]?.learnt && (days[i + 1]?.learnt ?? won)}
            />
            <ol>
              {days.map((d, i) => {
                const { x, y } = layout.pos[i]!,
                  name = t.common.weekday(fromDay(d.day));
                return (
                  <li
                    key={d.day}
                    className={s.day}
                    style={{ insetInlineStart: x, insetBlockStart: y - 29 }}
                    aria-current={d.day === ctx.today ? 'date' : undefined}
                  >
                    <span className={s.circle} data-learnt={d.learnt || undefined}>
                      {d.learnt ? <IconStarFilled size={24} aria-hidden /> : name}
                    </span>
                    {d.learnt && (
                      <span className={s.label}>
                        {name} <span className="sr-only">{t.week.learntDay}</span>
                      </span>
                    )}
                    {d.due.map((g) => (
                      <span key={g.id} className={s.label}>
                        {subject(g.subjectId)?.name} · {typeName(g, stage.examWord)}
                      </span>
                    ))}
                    {(d.entries.length > 0 || d.free) && (
                      <span className={s.label}>
                        <DayEntries entries={d.entries} free={d.free} />
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
            <Summit at={summit} won={won} />
          </>
        )}
      </div>
    </section>
  );
}
