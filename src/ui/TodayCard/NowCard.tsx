import IconArrowsExchange from '@tabler/icons-react/icons/IconArrowsExchange';
import IconCheck from '@tabler/icons-react/icons/IconCheck';
import { useApp } from '../../app/context.ts';
import { firstTap } from '../../app/hooks.ts';
import { attempt } from '../../app/feedback.ts';
import { endIntro } from '../../db/profiles.ts';
import { hasFaces } from '../../domain/progress.ts';
import type { ResolvedItem } from '../../domain/today.ts';
import type { PlanItem } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { SubjectIcon, subjectVar } from '../Icon/SubjectIcon.tsx';
import shared from '../shared.module.css';
import { Rating } from '../StepPanel/Rating.tsx';
import { ReadAloud } from '../StepPanel/ReadAloud.tsx';
import { useTask } from './task.ts';
import s from './TodayCard.module.css';
import { TodayItem } from './TodayItem.tsx';

/** The buttons of the card take turns in one place. A double tap must not reach the next one. */
const SPOT = 'now-card';

/** The one big task. Once it is ticked, the same card asks how safe the child is now. */
export function NowCard({
  entry,
  onShow,
  onSwap,
  onTicked,
  onRated,
}: {
  entry: ResolvedItem;
  onShow: () => void;
  onSwap: () => void;
  onTicked: (item: PlanItem) => void;
  onRated: () => void;
}) {
  const { data, stage } = useApp();
  const { sub, text, context, when, tick } = useTask(entry, onTicked);
  const { goal, item, stepTitle, done } = entry;
  const later = () => {
    onRated();
    void attempt(endIntro(data.profile.id, 'face'));
  };
  return (
    <article
      className={s.now}
      style={subjectVar(sub?.color)}
      onClickCapture={(e) => {
        if (!firstTap(SPOT)) e.stopPropagation();
      }}
    >
      {done && hasFaces(goal) ? (
        <>
          <ul>
            <TodayItem entry={entry} onShow={onShow} onTicked={onTicked} />
          </ul>
          <Rating goalId={goal.id} stepId={item.stepId} onRated={onRated} />
          <button type="button" className={shared.ghost} onClick={later}>
            {t.today.later}
          </button>
        </>
      ) : (
        <>
          <p className={s.context}>
            <SubjectIcon icon={sub?.icon ?? ''} />
            {[context.filter(Boolean).join(' · '), when].filter(Boolean).join(', ')}
          </p>
          <h3>
            <button type="button" onClick={onShow}>
              {text}
            </button>
          </h3>
          {text !== stepTitle && <p className={shared.help}>{stepTitle}</p>}
          {stage.readAloud && (
            <ReadAloud text={text === stepTitle ? text : `${text}. ${stepTitle}`} />
          )}
          <div className={s.actions}>
            <button
              type="button"
              className={`${shared.primary} ${s.doneButton}`}
              data-tour="tick"
              aria-label={t.today.doneLabel(text)}
              onClick={tick}
            >
              <IconCheck size={24} stroke={3} aria-hidden />
              {t.today.done}
            </button>
            {/* A routine is not part of the plan, so it has nothing to change places with. */}
            {goal.repeat !== 'daily' && (
              <button
                type="button"
                className={shared.btn}
                aria-label={t.today.swapLabel(text)}
                onClick={onSwap}
              >
                <IconArrowsExchange size={22} aria-hidden />
                {t.today.swap}
              </button>
            )}
          </div>
        </>
      )}
    </article>
  );
}
