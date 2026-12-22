import { useState } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt } from '../../app/feedback.ts';
import { fileSafe, saveFile } from '../../app/hooks.ts';
import { deleteGoal, setGoalDone } from '../../db/goals.ts';
import { exportPath } from '../../db/pathfile.ts';
import type { Goal, ID, Subject } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import shared from '../shared.module.css';
import s from './GoalEditor.module.css';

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
  const [asking, setAsking] = useState(false);
  const share = () =>
    void attempt(
      saveFile(`${fileSafe(goal.title)}.lernpfad.json`, exportPath(goal, subject, data.profile)),
    );
  return (
    <>
      <section className={s.more}>
        <p className={shared.help}>{neutral ? t.editor.exportNoteNeutral : t.editor.exportNote}</p>
        {changed && <p className={shared.help}>{t.editor.saveFirst}</p>}
        <div className={shared.row}>
          <button type="button" className={shared.btn} disabled={changed} onClick={share}>
            {t.editor.export}
          </button>
          {!goal.shelvedIn && (
            <button
              type="button"
              className={shared.btn}
              disabled={changed}
              onClick={() => {
                void attempt(setGoalDone(goal.id, goal.doneAt === undefined));
                onClose(goal.id);
              }}
            >
              {goal.doneAt === undefined ? t.goals.markDone : t.goals.reopen}
            </button>
          )}
          <button type="button" className={shared.danger} onClick={() => setAsking(true)}>
            {t.editor.delete}
          </button>
        </div>
      </section>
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
