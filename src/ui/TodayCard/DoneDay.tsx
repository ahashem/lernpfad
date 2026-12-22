import IconCheck from '@tabler/icons-react/icons/IconCheck';
import { useApp } from '../../app/context.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import { WordArt } from '../WordArt/WordArt.tsx';
import s from './TodayCard.module.css';

/** The finished day: the motto, large. The header already reads it out. */
export function DoneDay({ count }: { count: number }) {
  const { data, stage } = useApp();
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
      {count > 0 && (
        <p className={s.count}>
          <IconCheck size={22} stroke={3} aria-hidden />
          {t.today.doneCount(count)}
        </p>
      )}
    </div>
  );
}
