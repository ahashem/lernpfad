import { useWords } from '../../app/context.ts';
import { isIos, isSafari, isStandalone } from '../../app/hooks.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';

/** Safari removes a site's data after seven days without use, unless it is installed. */
export const needsInstall = (): boolean => isSafari() && !isStandalone();

export function InstallCard() {
  const words = useWords(t.install);
  if (!needsInstall()) return null;
  return (
    <aside className={`${shared.panel} ${shared.stack}`} aria-label={t.install.title}>
      <h2>{t.install.title}</h2>
      <p>{t.install.why}</p>
      <ol className={`${shared.stack} ${shared.numbered}`}>
        {(isIos() ? words.steps : words.macSteps).map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ol>
      <p className={shared.help}>{words.move}</p>
    </aside>
  );
}
