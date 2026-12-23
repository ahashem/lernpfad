import { useState } from 'react';
import { attempt } from '../../app/feedback.ts';
import { go } from '../../app/hooks.ts';
import { SHELF_PATH } from '../../config/paths.ts';
import { linkCode, readPackFile } from '../../db/pack.ts';
import type { Pack } from '../../db/packSchema.ts';
import { keepPack } from '../../db/shelf.ts';
import { t } from '../../i18n/index.ts';
import { FilePick } from '../../ui/Files/FilePick.tsx';
import shared from '../../ui/shared.module.css';

/** A link that was copied elsewhere, or a file. The app on the home screen gets no links. */
export function OpenPack() {
  const [pasted, setPasted] = useState(''),
    [missing, setMissing] = useState(false);
  const openLink = () => {
    const code = linkCode(pasted);
    setMissing(!code);
    if (code) go(`/pack/${code}`);
  };
  // A file has no address of its own, so it is opened from its entry.
  const openFile = async (pack: Pack) => go(`${SHELF_PATH}/${await keepPack(pack)}`);
  return (
    <section className={`${shared.panel} ${shared.stack}`}>
      <form
        className={shared.stack}
        onSubmit={(e) => {
          e.preventDefault();
          openLink();
        }}
      >
        <label className={shared.field}>
          {t.shelf.paste}
          <input value={pasted} autoComplete="off" onChange={(e) => setPasted(e.target.value)} />
        </label>
        {missing && (
          <p className={shared.error} role="alert">
            {t.shelf.noLink}
          </p>
        )}
        <div className={shared.end}>
          <button type="submit" className={shared.btn}>
            {t.shelf.open}
          </button>
        </div>
      </form>
      <FilePick
        label={t.shelf.file}
        read={readPackFile}
        onRead={(pack) => void attempt(openFile(pack))}
      />
    </section>
  );
}
