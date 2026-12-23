import IconArrowLeft from '@tabler/icons-react/icons/IconArrowLeft';
import type { ReactNode } from 'react';
import { useApp } from '../../app/context.ts';
import { shareOn } from '../../config/flags.ts';
import { t } from '../../i18n/index.ts';
import { InstallCard } from '../../ui/Install/InstallCard.tsx';
import shared from '../../ui/shared.module.css';
import { DaysSettings } from './DaysSettings.tsx';
import { DeleteProfile, SchoolYear } from './LifeCycle.tsx';
import { ProfileSettings } from './ProfileSettings.tsx';
import s from './Settings.module.css';
import { FileSettings, StorageSettings } from './StorageSettings.tsx';
import { SubjectSettings } from './SubjectSettings.tsx';

export function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={`${shared.panel} ${shared.stack}`} aria-label={title}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

export function Settings() {
  const { canEdit } = useApp();
  return (
    <main className={s.page}>
      <header className={shared.row}>
        <a className={shared.btn} href="#/">
          <IconArrowLeft size={20} aria-hidden />
          {t.settings.back}
        </a>
        <h1>{canEdit ? t.settings.title : t.settings.gateTitle}</h1>
      </header>
      {canEdit ? (
        <>
          <InstallCard />
          <Block title={t.settings.profile}>
            <ProfileSettings />
          </Block>
          <Block title={t.settings.subjects}>
            <SubjectSettings />
          </Block>
          <Block title={t.settings.holidays}>
            <DaysSettings />
          </Block>
          <Block title={t.settings.storage}>
            <StorageSettings />
          </Block>
          {/* With sharing on, a Pfad-Datei is opened in the Fundstücke. */}
          {!shareOn() && (
            <Block title={t.settings.files}>
              <FileSettings />
            </Block>
          )}
          <Block title={t.settings.year}>
            <SchoolYear />
          </Block>
          <Block title={t.settings.deleteProfile}>
            <DeleteProfile />
          </Block>
        </>
      ) : (
        <p>{t.settings.gateText}</p>
      )}
    </main>
  );
}
