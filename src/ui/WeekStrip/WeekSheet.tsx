import IconPlus from '@tabler/icons-react/icons/IconPlus';
import { useApp } from '../../app/context.ts';
import { fromDay } from '../../domain/dates.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import { typeName } from '../Goals/GoalBanner.tsx';
import { PlanOffer } from '../PlanOffer/PlanOffer.tsx';
import { PlanButtonLabel } from '../Plan/PlanButtonLabel.tsx';
import shared from '../shared.module.css';
import { DayEntries } from './DayEntries.tsx';
import { useWeek } from './useWeek.ts';
import s from './WeekSheet.module.css';

/** The week day by day, for screens too narrow to name the entries in the strip. */
export function WeekSheet({
  onClose,
  onWeekGoal,
  onPlan,
}: {
  onClose: () => void;
  onWeekGoal: () => void;
  onPlan: () => void;
}) {
  const { data, stage, ctx, subject } = useApp();
  const { days, learnt } = useWeek();
  return (
    <Dialog title={t.week.own} sheet onClose={onClose}>
      <div className={s.head}>
        <p>{t.week.learnt(learnt, data.profile.weekGoal)}</p>
        <button type="button" className={shared.btn} onClick={onWeekGoal}>
          {t.week.goalButton}
        </button>
      </div>
      <PlanOffer />
      <ol className={s.days}>
        {days.map((d) => (
          <li key={d.day} aria-current={d.day === ctx.today ? 'date' : undefined}>
            <strong>{t.common.weekday(fromDay(d.day))}</strong>
            <div>
              {d.due.map((g) => (
                <p key={g.id}>
                  {subject(g.subjectId)?.name} · {typeName(g, stage.examWord)}
                </p>
              ))}
              <DayEntries entries={d.entries} free={d.free} />
            </div>
          </li>
        ))}
      </ol>
      <button type="button" className={shared.primary} onClick={onPlan}>
        <IconPlus size={20} aria-hidden />
        <PlanButtonLabel />
      </button>
    </Dialog>
  );
}
