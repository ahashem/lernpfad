import { adopt } from './de/adopt.ts';
import { child } from './de/child.ts';
import { expected } from './de/expected.ts';
import { muslimPack } from './de/muslimPack.ts';
import { packsPage } from './de/packsPage.ts';
import { packSend } from './de/packSend.ts';
import { packView } from './de/packView.ts';
import { parent } from './de/parent.ts';
import { share } from './de/share.ts';
import { shelf } from './de/shelf.ts';
import { tour } from './de/tour.ts';
import { undo } from './de/undo.ts';
export { pasteWords } from './de/paste.ts';

export const t = {
  ...child,
  ...parent,
  ...share,
  ...packView,
  ...packSend,
  ...adopt,
  ...shelf,
  ...expected,
  ...undo,
  tour,
  ...packsPage,
  ...muslimPack,
};
