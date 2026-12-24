import { useState } from 'react';
import { attempt } from '../../app/feedback.ts';
import { SHELF_PATH } from '../../config/paths.ts';
import { useProfiles } from '../../db/index.ts';
import type { Pack } from '../../db/packSchema.ts';
import { removePack, useKeptPacks, type Kept } from '../../db/shelf.ts';
import type { Profile } from '../../domain/types.ts';
import { useWords } from '../../app/context.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../../ui/Dialog/Dialog.tsx';
import { Adopted } from '../../ui/Share/Adopted.tsx';
import shared from '../../ui/shared.module.css';
import { counted } from '../../ui/Share/PackPreview.tsx';
import s from './PackScreen.module.css';
import { OpenPack } from './OpenPack.tsx';

/** Such as "Klasse 5. 6 Fächer, 27 Tests, 5 Routinen". */
function summary({ grade, subjects }: Pack): string {
  const names = subjects.flatMap((x) => x.name ?? []);
  const titles = subjects
    .flatMap((x) => x.topics?.books ?? [])
    .reduce((sum, b) => sum + b.topics.length, 0);
  const all = counted(
    subjects.flatMap((x) => x.goals),
    titles,
  ).join(', ');
  const which = names.length > 1 ? t.shelf.subjects(names.length) : names[0];
  const rest = [which, all].filter(Boolean).join(', ');
  return grade ? `${t.shelf.klasse(grade)}. ${rest}` : rest;
}

interface EntryProps {
  kept: Kept;
  profiles: Profile[];
  /** Fits the headings of the page around it. */
  Heading: 'h2' | 'h3';
}
function Entry({ kept: { row, pack, title }, profiles, Heading }: EntryProps) {
  const name = title || t.shelf.unnamed;
  const [removing, setRemoving] = useState(false);
  const taken = (row.adopted ?? []).flatMap(({ profileId, at }) => {
    const profile = profiles.find((p) => p.id === profileId);
    return profile ? [{ profile, at }] : [];
  });
  const remove = () => void attempt(removePack(row));
  const { removeNote } = useWords(t.undo);
  return (
    <li className={`${shared.panel} ${shared.stack} ${s.entry}`}>
      <Heading>{name}</Heading>
      {pack && <p className={shared.help}>{summary(pack)}</p>}
      {taken.length === 0 && <p className={shared.help}>{t.shelf.seen(row.seenAt)}</p>}
      {taken.map((x) => (
        <Adopted key={x.profile.id} shelfId={row.id} title={name} {...x} />
      ))}
      <div className={shared.row}>
        {pack && (
          <a
            className={shared.btn}
            href={`#${SHELF_PATH}/${row.id}`}
            aria-label={t.shelf.showOne(name)}
          >
            {t.shelf.show}
          </a>
        )}
        <button
          type="button"
          className={shared.ghost}
          aria-label={t.shelf.removeOne(name)}
          onClick={taken.length ? () => setRemoving(true) : remove}
        >
          {t.shelf.remove}
        </button>
      </div>
      {removing && (
        <Dialog title={t.undo.remove} onClose={() => setRemoving(false)}>
          <p>{removeNote}</p>
          <div className={shared.end}>
            <button type="button" className={shared.primary} onClick={remove}>
              {t.shelf.remove}
            </button>
          </div>
        </Dialog>
      )}
    </li>
  );
}

/** The opened packs and the ways to open one. The list is the same for every child. */
export function Shelf({ heading }: { heading: 'h2' | 'h3' }) {
  const kept = useKeptPacks();
  const profiles = useProfiles() ?? [];
  const words = useWords(t.shelf);
  return (
    <>
      <p>{words.intro}</p>
      <OpenPack />
      {kept?.length === 0 && <p>{words.empty}</p>}
      <ul className={shared.stack}>
        {kept?.map((k) => (
          <Entry key={k.row.id} kept={k} profiles={profiles} Heading={heading} />
        ))}
      </ul>
      <p className={shared.help}>{words.note}</p>
    </>
  );
}

/** Every pack that was opened on this device. */
export function ShelfScreen() {
  return (
    <main className={`${shared.stack} ${s.page}`}>
      <h1>{t.shelf.title}</h1>
      <Shelf heading="h2" />
      <a className={shared.btn} href="#/">
        {t.packView.back}
      </a>
    </main>
  );
}
