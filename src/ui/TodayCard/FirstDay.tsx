import IconChevronRight from '@tabler/icons-react/icons/IconChevronRight';
import IconLock from '@tabler/icons-react/icons/IconLock';
import { useApp, useWords } from '../../app/context.ts';
import { notice } from '../../app/feedback.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import s from './TodayCard.module.css';

/** Nothing was entered yet: three ways to begin, instead of an empty day. */
export function FirstDay({
  onHomework,
  onTest,
  onRoutine,
}: {
  onHomework: () => void;
  onTest: () => void;
  onRoutine: () => void;
}) {
  const { stage, canEdit } = useApp();
  const words = useWords(t.firstDay);
  const starts = [
    { id: 'homework', open: true, start: onHomework },
    { id: 'test', open: canEdit || stage.childTests, start: onTest },
    { id: 'routine', open: canEdit || stage.childPlans, start: onRoutine },
  ] as const;
  return (
    <section className={s.card} data-tour="today" aria-label={t.today.region}>
      <h2 className={s.ask}>{words.title}</h2>
      <p className={shared.help}>{words.intro}</p>
      <ol className={s.starts}>
        {starts.map(({ id, open, start }) => (
          <li key={id}>
            <button
              type="button"
              data-tour={id === 'homework' ? 'first' : undefined}
              onClick={open ? start : () => notice(words.askParent)}
            >
              <span>
                <b>{words[id][0]}</b>
                <small>{words[id][1]}</small>
              </span>
              {open ? (
                <IconChevronRight size={24} aria-hidden />
              ) : (
                <small className={s.locked}>
                  <IconLock size={18} aria-hidden />
                  {words.parents}
                </small>
              )}
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
