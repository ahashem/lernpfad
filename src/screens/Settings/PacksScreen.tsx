import IconArrowLeft from '@tabler/icons-react/icons/IconArrowLeft';
import { useApp, useWords } from '../../app/context.ts';
import { muslimPackOn, packsOn, shareOn } from '../../config/flags.ts';
import { t } from '../../i18n/index.ts';
import shared from '../../ui/shared.module.css';
import { Shelf } from '../Share/ShelfScreen.tsx';
import { MuslimPack } from './MuslimPack.tsx';
import { OfficialPacks } from './OfficialPacks.tsx';
import { RoutinePacks } from './RoutinePacks.tsx';
import s from './Settings.module.css';

export function PacksScreen() {
  const { canEdit, suggestions } = useApp();
  const words = useWords(t.settings);
  return (
    <main className={s.page}>
      <header className={shared.row}>
        <a className={shared.btn} href="#/settings">
          <IconArrowLeft size={20} aria-hidden />
          {t.packsPage.back}
        </a>
        <h1>{canEdit ? t.packsPage.title : t.settings.gateTitle}</h1>
      </header>
      {!canEdit && <p>{words.gateText}</p>}
      {canEdit && suggestions.size === 0 && <RoutinePacks />}
      {canEdit && packsOn() && (
        <section className={shared.stack} aria-label={t.packsPage.official}>
          <h2>{t.packsPage.official}</h2>
          <OfficialPacks />
        </section>
      )}
      {canEdit && suggestions.size > 0 && <RoutinePacks />}
      {canEdit && muslimPackOn() && <MuslimPack />}
      {canEdit && shareOn() && (
        <section className={shared.stack} aria-label={t.shelf.title}>
          <h2>{t.shelf.title}</h2>
          <Shelf heading="h3" />
        </section>
      )}
    </main>
  );
}
