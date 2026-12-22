import { siteConfig } from '../../../site.config.ts';
import { t } from '../../i18n/index.ts';
import shared from '../../ui/shared.module.css';
import s from './Legal.module.css';

/** Shows what the owner wrote in site.config.ts, as plain text. */
export function Legal({ page }: { page: 'imprint' | 'privacy' }) {
  const text = siteConfig[page].filter((x) => x.trim());
  return (
    <main className={`${shared.panel} ${shared.stack} ${s.page}`}>
      <h1>{t.legal[page]}</h1>
      {text.length ? text.map((x, i) => <p key={i}>{x}</p>) : <p>{t.legal.missing}</p>}
      <a className={shared.btn} href="#/">
        {t.legal.back}
      </a>
    </main>
  );
}
