import { useState, type FormEvent } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt } from '../../app/feedback.ts';
import { templateSections } from '../../config/templates.ts';
import { defaultTitle, makeGoal, saveGoal } from '../../db/goals.ts';
import { newId } from '../../db/newId.ts';
import { goalIssue } from '../../db/goalCheck.ts';
import { finishDraft } from '../../domain/goalDraft.ts';
import type { Goal, GoalType, ID, Section } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import shared from '../shared.module.css';
import { ChecklistField, type Mode } from './ChecklistField.tsx';
import { GoalActions } from './GoalActions.tsx';
import s from './GoalEditor.module.css';
import { GoalFields, MoreFields } from './GoalFields.tsx';

export function GoalEditor({
  goal,
  subjectId,
  startOn = 'list',
  newType,
  onClose,
}: {
  goal: Goal | null;
  subjectId: ID | null;
  /** The way of filling in the checklist that is open first. */
  startOn?: Mode;
  /** For a new goal, where the stage's usual type does not fit. */
  newType?: GoalType;
  onClose: (saved?: ID) => void;
}) {
  const { data, stage, subject } = useApp();
  const [draft, setDraft] = useState<Goal>(
    () =>
      goal ?? {
        ...makeGoal(
          {
            profileId: data.profile.id,
            subjectId: subjectId ?? data.subjects.find((x) => !x.archived)?.id ?? '',
            type: newType ?? stage.firstGoal,
            title: '',
            date: null,
          },
          stage.routine,
        ),
        sections: [],
      },
  );
  const [touched, setTouched] = useState(false),
    [changed, setChanged] = useState(false),
    [asking, setAsking] = useState(false),
    [error, setError] = useState('');
  const set = (patch: Partial<Goal>) => {
    setChanged(true);
    setDraft((d) => ({ ...d, ...patch }));
  };
  const setSections = (sections: Section[]) => {
    setTouched(true);
    set({ sections });
  };
  const sub = subject(draft.subjectId);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next = finishDraft(draft, {
      title: defaultTitle(draft.type, sub?.name ?? '', draft.typeLabel?.trim() || stage.examWord),
      template: () => templateSections(draft.type, newId, stage.routine),
      touched,
      newId,
    });
    const issue = goalIssue(next);
    if (issue) {
      setError(t.goalError[issue]);
      return;
    }
    if (await attempt(saveGoal(next))) onClose(next.id);
  };

  const leave = () => (changed ? setAsking(true) : onClose());

  return (
    <Dialog
      title={goal ? t.editor.editTitle : t.editor.newTitle}
      onClose={leave}
      dismissable={false}
    >
      <form
        className={shared.stack}
        onSubmit={(e) => void attempt(submit(e))}
        onChange={() => setChanged(true)}
      >
        <GoalFields draft={draft} set={set} />
        <MoreFields draft={draft} set={set} />

        <ChecklistField
          draft={draft}
          saved={goal?.sections ?? []}
          subject={sub}
          touched={touched}
          startOn={startOn}
          onChange={setSections}
          onUntouched={(sections) => {
            setTouched(false);
            set({ sections });
          }}
        />

        {error && (
          <p className={shared.error} role="alert">
            {error}
          </p>
        )}
        <div className={`${shared.end} ${s.actions}`}>
          <button type="button" className={shared.btn} onClick={leave}>
            {t.common.cancel}
          </button>
          <button type="submit" className={shared.primary} disabled={!sub}>
            {t.common.save}
          </button>
        </div>
      </form>
      {goal && sub && <GoalActions goal={goal} subject={sub} changed={changed} onClose={onClose} />}
      {asking && (
        <Dialog title={t.editor.discard} centered onClose={() => setAsking(false)}>
          <p>{t.editor.discardAsk}</p>
          <div className={shared.row}>
            <button type="button" className={shared.btn} onClick={() => setAsking(false)}>
              {t.editor.keepEditing}
            </button>
            <button type="button" className={shared.danger} onClick={() => onClose()}>
              {t.editor.discardYes}
            </button>
          </div>
        </Dialog>
      )}
    </Dialog>
  );
}
