import { useEffect, useState } from 'react';
import { useWords } from '../../app/context.ts';
import { attempt, toast } from '../../app/feedback.ts';
import { shareLink } from '../../app/hooks.ts';
import { savePack } from '../../app/savePack.ts';
import { checkFile, mentions, packLink } from '../../db/pack.ts';
import type { Pack } from '../../db/packSchema.ts';
import { FileError } from '../../db/schema.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';

interface Ready {
  of: string;
  link: string;
  error: string;
  file: boolean;
}

/** The link and the file, or why there is none. */
async function prepare(of: string, tooBig: string, tooBigForFile: string): Promise<Ready> {
  const pack = JSON.parse(of) as Pack,
    ready = { of, link: '', error: '', file: false };
  try {
    checkFile(pack);
    ready.file = true;
    ready.link = await packLink(pack, location.href);
  } catch (e) {
    if (!(e instanceof FileError)) throw e;
    const whole = e.code === 'size' ? tooBigForFile : t.share.impossible;
    ready.error = ready.file ? tooBig : whole;
  }
  return ready;
}

/** The warning about the nickname, and the ways to send a pack. */
export function SendPack({
  pack,
  nickname,
  tooBig,
}: {
  pack: Pack;
  nickname: string;
  tooBig: string;
}) {
  const words = useWords(t.share),
    { tooBigForFile } = useWords(t.packSend);
  const of = JSON.stringify(pack);
  const [made, setMade] = useState<Ready | null>(null);
  // The link is ready before the tap: a share menu opens only right after it.
  // Making a link blocks the page for a moment, so it waits until typing has paused.
  useEffect(() => {
    const wait = setTimeout(
      () => void attempt(prepare(of, tooBig, tooBigForFile).then(setMade)),
      300,
    );
    return () => clearTimeout(wait);
  }, [of, tooBig, tooBigForFile]);
  // A link of an earlier choice could hold what has been unticked since.
  const ready = made?.of === of ? made : null;
  const send = async () => {
    if ((await shareLink(ready!.link)) === 'copied') toast(t.share.copied);
  };
  return (
    <>
      {mentions(pack, nickname) && (
        <p className={shared.error} role="alert">
          {words.name(nickname)}
        </p>
      )}
      <p className={shared.help}>{t.share.final}</p>
      {ready?.error && (
        <p className={shared.error} role="alert">
          {ready.error}
        </p>
      )}
      {ready?.link && (
        <label className={shared.field}>
          {t.share.link}
          <input readOnly value={ready.link} onFocus={(e) => e.target.select()} />
        </label>
      )}
      <div className={shared.end}>
        <button
          type="button"
          className={shared.btn}
          disabled={!ready?.file}
          onClick={() => void attempt(savePack(pack))}
        >
          {t.packSend.file}
        </button>
        <button
          type="button"
          className={shared.primary}
          disabled={!ready?.link}
          onClick={() => void attempt(send())}
        >
          {t.share.send}
        </button>
      </div>
    </>
  );
}
