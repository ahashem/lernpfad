import IconCheck from '@tabler/icons-react/icons/IconCheck';
import type { ReactNode } from 'react';
import { useToday } from '../../app/hooks.ts';
import { MAX_GRADE, MIN_GRADE } from '../../config/stages.ts';
import { stepAccess } from '../../domain/unlock.ts';
import { APP_NAME } from '../../i18n/appName.ts';
import { t } from '../../i18n/index.ts';
import { PathMap } from '../../ui/PathMap/PathMap.tsx';
import s from './Intro.module.css';
import { SAMPLE_GOAL, SAMPLE_PROGRESS } from './samplePath.ts';

/** What a family sees that has never used the app. `children` are the ways to begin. */
export function Intro({ children }: { children: ReactNode }) {
  const today = useToday();
  return (
    <main className={s.page}>
      <div className={s.pitch}>
        <p className={s.name}>{APP_NAME}</p>
        <h1>{t.intro.title}</h1>
        <p className={s.lead}>{t.intro.lead(MIN_GRADE, MAX_GRADE)}</p>
        <ul className={s.facts}>
          {t.intro.facts.map((x) => (
            <li key={x}>
              <IconCheck size={22} stroke={3} aria-hidden />
              {x}
            </li>
          ))}
        </ul>
        {children}
      </div>
      <figure className={s.sample}>
        <figcaption>{t.intro.sample}</figcaption>
        <div inert>
          <PathMap
            goal={SAMPLE_GOAL}
            color="blue"
            progress={SAMPLE_PROGRESS}
            access={stepAccess(SAMPLE_GOAL, SAMPLE_PROGRESS, [], today)}
            today={today}
            selected={null}
            rowH={160}
            onSelect={() => undefined}
          />
        </div>
      </figure>
    </main>
  );
}
