import { attempt } from '../../app/feedback.ts';
import { SHELF_PATH } from '../../config/paths.ts';
import type { Pack } from '../../db/packSchema.ts';
import { removePack, useKeptPacks, type Kept } from '../../db/shelf.ts';
import { t } from '../../i18n/index.ts';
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

function Entry({ kept: { row, pack, title } }: { kept: Kept }) {
  const name = title || t.shelf.unnamed;
  return (
    <li className={`${shared.panel} ${shared.stack} ${s.entry}`}>
      <h2>{name}</h2>
      {pack && <p className={shared.help}>{summary(pack)}</p>}
      <p className={shared.help}>{t.shelf.seen(row.seenAt)}</p>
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
          onClick={() => void attempt(removePack(row))}
        >
          {t.shelf.remove}
        </button>
      </div>
    </li>
  );
}

/** Every pack that was opened on this device. */
export function ShelfScreen() {
  const kept = useKeptPacks();
  return (
    <main className={`${shared.stack} ${s.page}`}>
      <h1>{t.shelf.title}</h1>
      <p>{t.shelf.intro}</p>
      <OpenPack />
      {kept?.length === 0 && <p>{t.shelf.empty}</p>}
      <ul className={shared.stack}>
        {kept?.map((k) => (
          <Entry key={k.row.id} kept={k} />
        ))}
      </ul>
      <p className={shared.help}>{t.shelf.note}</p>
      <a className={shared.btn} href="#/">
        {t.packView.back}
      </a>
    </main>
  );
}
