import { useEffect, useState } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt, toast } from '../../app/feedback.ts';
import { shareLink } from '../../app/hooks.ts';
import { makePack, packLink } from '../../db/pack.ts';
import { FileError } from '../../db/schema.ts';
import type { Goal, Subject } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import shared from '../shared.module.css';
import { mentions, PackPreview } from './PackPreview.tsx';

/** What will be sent, and then the link. */
export function ShareDialog({
  goal,
  subject,
  onClose,
}: {
  goal: Goal;
  subject: Subject;
  onClose: () => void;
}) {
  const { data } = useApp();
  const { nickname } = data.profile;
  // Once, when the dialog opens. The link is ready before the tap: a share menu opens only right after it.
  const [pack] = useState(() => makePack(goal, subject, data.profile));
  const [link, setLink] = useState(''),
    [error, setError] = useState('');
  useEffect(() => {
    void attempt(
      packLink(pack, location.href.split('#')[0]!).then(setLink, (e: unknown) => {
        if (!(e instanceof FileError)) throw e;
        setError(e.code === 'size' ? t.share.tooBig : t.share.impossible);
      }),
    );
  }, [pack]);
  const send = async () => {
    if ((await shareLink(link)) === 'copied') toast(t.share.copied);
  };
  const shown = pack.goals[0]!;
  return (
    <Dialog title={t.share.title} onClose={onClose}>
      <p>{t.share.check}</p>
      <p className={shared.help}>{t.share.rights}</p>
      {mentions(shown, nickname) && (
        <p className={shared.error} role="alert">
          {t.share.name(nickname)}
        </p>
      )}
      <PackPreview goal={shown} word={nickname} />
      <p className={shared.help}>{t.share.final}</p>
      {error && (
        <p className={shared.error} role="alert">
          {error}
        </p>
      )}
      {link && (
        <label className={shared.field}>
          {t.share.link}
          <input readOnly value={link} onFocus={(e) => e.target.select()} />
        </label>
      )}
      <div className={shared.end}>
        <button
          type="button"
          className={shared.primary}
          disabled={!link}
          onClick={() => void attempt(send())}
        >
          {t.share.send}
        </button>
      </div>
    </Dialog>
  );
}
