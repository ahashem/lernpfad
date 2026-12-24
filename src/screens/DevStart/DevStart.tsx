import { useState } from 'react';
import { halfYear } from '../../../tests/unit/halfYear.ts';
import { attempt } from '../../app/feedback.ts';
import { go, remember, useOfficialPacks, useToday } from '../../app/hooks.ts';
import { GRADES } from '../../config/stages.ts';
import { useProfiles, useShelf } from '../../db/index.ts';
import { deleteProfile } from '../../db/profiles.ts';
import { removePack } from '../../db/shelf.ts';
import { SCHOOL_TYPES, type ID } from '../../domain/types.ts';
import { devStart } from '../../i18n/de/devStart.ts';
import { t } from '../../i18n/index.ts';
import shared from '../../ui/shared.module.css';
import { adoptingChild, officialChild, plainChild, schoolTypeChild } from './testChild.ts';

/** Only in development: each button empties the app and starts it with one test child, or none. */
export function DevStart({ onStart }: { onStart: (id: ID) => void }) {
  const profiles = useProfiles(),
    shelf = useShelf(),
    packs = useOfficialPacks(),
    today = useToday();
  const [busy, setBusy] = useState(false);
  if (!profiles || !shelf) return null;

  const start = async (create?: () => Promise<ID>) => {
    setBusy(true);
    try {
      for (const { id } of profiles) await deleteProfile(id);
      for (const row of shelf) await removePack(row);
      remember('lp.activeProfile', null);
      if (create) onStart(await create());
      else go('/');
    } finally {
      setBusy(false);
    }
  };
  const button = (label: string, create?: () => Promise<ID>) => (
    <button
      key={label}
      type="button"
      className={shared.btn}
      disabled={busy}
      onClick={() => void attempt(start(create))}
    >
      {label}
    </button>
  );
  return (
    <main className={`${shared.panel} ${shared.stack}`}>
      <h1>{devStart.title}</h1>
      <p>{devStart.note}</p>
      <p>{devStart.now(profiles.map((p) => p.nickname))}</p>
      <div className={shared.row}>{button(devStart.empty)}</div>
      <h2>{devStart.official}</h2>
      <div className={shared.row}>
        {packs.map((x) => button(x.pack.title, () => officialChild(x, today)))}
      </div>
      <h2>{devStart.adopted}</h2>
      <div className={shared.row}>
        {button(halfYear.title, () => adoptingChild(halfYear, today))}
      </div>
      <h2>{devStart.schoolType}</h2>
      <div className={shared.row}>
        {SCHOOL_TYPES.map((x) => button(t.schoolType.names[x], () => schoolTypeChild(x, today)))}
      </div>
      <h2>{devStart.plain}</h2>
      <div className={shared.row}>
        {GRADES.map((grade) => button(t.shelf.klasse(grade), () => plainChild(grade, today)))}
      </div>
    </main>
  );
}
