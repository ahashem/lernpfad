import { useState } from 'react';
import { halfYear } from '../../../tests/unit/halfYear.ts';
import { attempt } from '../../app/feedback.ts';
import { go, remember, useOfficialPacks, useToday } from '../../app/hooks.ts';
import { GRADES } from '../../config/stages.ts';
import { useProfiles } from '../../db/index.ts';
import { deleteProfile, updateProfile } from '../../db/profiles.ts';
import { removePack, useKeptPacks } from '../../db/shelf.ts';
import { INTRO, SCHOOL_TYPES, type ID } from '../../domain/types.ts';
import { devStart } from '../../i18n/de/devStart.ts';
import { t } from '../../i18n/index.ts';
import shared from '../../ui/shared.module.css';
import {
  adoptingChild,
  officialChild,
  plainChild,
  schoolTypeChild,
  TEST_EMOJI,
} from './testChild.ts';

/** Only in development: each button swaps the test children for a new one, or none. Others stay. */
export function DevStart({ onStart }: { onStart: (id: ID) => void }) {
  const profiles = useProfiles(),
    kept = useKeptPacks(),
    packs = useOfficialPacks(),
    today = useToday();
  const [busy, setBusy] = useState(false),
    [tour, setTour] = useState(false);
  if (!profiles || !kept) return null;

  const start = async (create?: () => Promise<ID>) => {
    setBusy(true);
    try {
      const tests = new Set(profiles.filter((p) => p.emoji === TEST_EMOJI).map((p) => p.id));
      for (const id of tests) await deleteProfile(id);
      // The half year goes too, unless another child has taken it over.
      for (const { row, title } of kept)
        if (title === halfYear.title && (row.adopted ?? []).every((a) => tests.has(a.profileId)))
          await removePack(row);
      remember('lp.activeProfile', null);
      if (!create) return go('/');
      const id = await create();
      if (tour) await updateProfile(id, { intro: [...INTRO] });
      onStart(id);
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
      <p>{devStart.now(profiles.map((p) => `${p.emoji} ${p.nickname}`))}</p>
      <div className={shared.row}>{button(devStart.empty)}</div>
      <label className={shared.check}>
        <input type="checkbox" checked={tour} onChange={(e) => setTour(e.target.checked)} />
        {devStart.tour}
      </label>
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
