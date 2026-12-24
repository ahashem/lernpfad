import { useApp, useWords } from '../../app/context.ts';
import { makePack } from '../../db/makePack.ts';
import type { Goal } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import shared from '../shared.module.css';
import { PackPreview } from './PackPreview.tsx';
import { SendPack } from './SendPack.tsx';

/** One goal: what will be sent, and then the link or the file. */
export function ShareDialog({ goal, onClose }: { goal: Goal; onClose: () => void }) {
  const { data } = useApp();
  const { nickname } = data.profile;
  const words = useWords(t.share);
  const pack = makePack(data, [goal]);
  return (
    <Dialog title={t.share.title} onClose={onClose}>
      <p>{words.check}</p>
      <p className={shared.help}>{t.share.rights}</p>
      <PackPreview pack={pack} word={nickname} />
      <SendPack pack={pack} nickname={nickname} tooBig={words.tooBig} />
    </Dialog>
  );
}
