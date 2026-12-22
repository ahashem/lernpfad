import { siteConfig } from '../../../site.config.ts';
import { legalText } from '../../i18n/de/legal.ts';
import { t } from '../../i18n/index.ts';
import shared from '../../ui/shared.module.css';
import s from './Legal.module.css';

export function Legal({ page }: { page: 'imprint' | 'privacy' }) {
  return (
    <main className={`${shared.panel} ${shared.stack} ${s.page}`}>
      <h1>{t.legal[page]}</h1>
      {siteConfig.owner ? (
        legalText[page](siteConfig).map(({ title, blocks }) => (
          <section key={title ?? blocks.join()} className={shared.stack}>
            {title && <h2>{title}</h2>}
            {blocks.map((block) =>
              typeof block === 'string' ? (
                <p key={block}>{block}</p>
              ) : (
                <ul key={block.join()} className={s.list}>
                  {block.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ),
            )}
          </section>
        ))
      ) : (
        <p>{t.legal.missing}</p>
      )}
      <a className={shared.btn} href="#/">
        {t.legal.back}
      </a>
    </main>
  );
}
