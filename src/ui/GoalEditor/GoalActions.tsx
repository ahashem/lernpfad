import { useState } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt } from '../../app/feedback.ts';
import { fileSafe, saveFile } from '../../app/hooks.ts';
import { deleteGoal, setGoalDone } from '../../db/goals.ts';
import { exportPath } from '../../db/pathfile.ts';
import { shareOn } from '../../config/flags.ts';
import { ShareDialog } from '../Share/ShareDialog.tsx';
import { savePack } from '../../app/savePack.ts';
import { makePack } from '../../db/makePack.ts';
import type { Goal, ID, Subject } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import shared from '../shared.module.css';
import s from './GoalEditor.module.css';
import { APP_NAME } from '../../i18n/appName.ts';

/** Share, close and delete a goal that is already saved. */
export function GoalActions({
  goal,
  subject,
  changed,
  onClose,
}: {
  goal: Goal;
  subject: Subject;
  /** The editor holds changes that are not saved yet. */
  changed: boolean;
  onClose: (saved?: ID) => void;
}) {
  const { data, neutral } = useApp();
  const [asking, setAsking] = useState(false),
    [linking, setLinking] = useState(false);
  const closed = goal.doneAt !== undefined || goal.shelvedIn !== undefined;
  const share = () =>
    void attempt(
      shareOn()
        ? savePack(makePack(data, [goal]))
        : saveFile(
            `${fileSafe(goal.title)}.${APP_NAME.toLowerCase()}.json`,
            exportPath(goal, subject, data.profile),
          ),
    );
  return (
    <>
      <section className={s.more}>
        <p className={shared.help}>{neutral ? t.editor.exportNoteNeutral : t.editor.exportNote}</p>
        {changed && <p className={shared.help}>{t.editor.saveFirst}</p>}
        <div className={shared.row}>
          {/* Homework is not part of a pack, so it cannot be shared once packs are on. */}
          {!(shareOn() && goal.type === 'homework') && (
            <>
              {shareOn() && (
                <button
                  type="button"
                  className={shared.btn}
                  disabled={changed}
                  onClick={() => setLinking(true)}
                >
                  {t.share.button}
                </button>
              )}
              <button type="button" className={shared.btn} disabled={changed} onClick={share}>
                {shareOn() ? t.packSend.file : t.editor.export}
              </button>
            </>
          )}
          <button
            type="button"
            className={shared.btn}
            disabled={changed}
            onClick={() => {
              void attempt(setGoalDone(goal.id, !closed));
              onClose(goal.id);
            }}
          >
            {closed ? t.goals.reopen : t.goals.markDone}
          </button>
          <button type="button" className={shared.danger} onClick={() => setAsking(true)}>
            {t.editor.delete}
          </button>
        </div>
      </section>
      {linking && <ShareDialog goal={goal} onClose={() => setLinking(false)} />}
      {asking && (
        <Dialog title={t.editor.delete} centered onClose={() => setAsking(false)}>
          <p>{t.editor.deleteAsk}</p>
          <div className={shared.row}>
            <button type="button" className={shared.btn} onClick={() => setAsking(false)}>
              {t.common.cancel}
            </button>
            <button
              type="button"
              className={shared.danger}
              onClick={() => {
                void attempt(deleteGoal(goal.id));
                onClose();
              }}
            >
              {t.common.delete}
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
