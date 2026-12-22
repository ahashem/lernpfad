import { useState, type FormEvent } from 'react';
import { useApp } from '../../app/context.ts';
import { fileSafe, saveFile } from '../../app/hooks.ts';
import { scaleById } from '../../config/scales.ts';
import { templateSections } from '../../config/templates.ts';
import {
  defaultTitle,
  deleteGoal,
  makeGoal,
  newId,
  saveGoal,
  setGoalDone,
} from '../../db/actions.ts';
import { exportPath } from '../../db/pathfile.ts';
import { goalSchema, LIMITS, withinLimits } from '../../db/schema.ts';
import type { Goal, GoalType, ID, Repeat, Section } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import shared from '../shared.module.css';
import { ChecklistEditor, tidy } from './ChecklistEditor.tsx';
import s from './GoalEditor.module.css';
import { PasteEditor } from './PasteEditor.tsx';

const TYPES = Object.keys(t.goalType) as GoalType[],
  REPEATS = Object.keys(t.repeat) as Repeat[];

export default function GoalEditor({
  goal,
  subjectId,
  onClose,
}: {
  goal: Goal | null;
  subjectId: ID | null;
  onClose: (saved?: ID) => void;
}) {
  const { data, stage, neutral, attempt, subject } = useApp();
  const subjects = data.subjects.filter((x) => !x.archived || x.id === goal?.subjectId);
  const [draft, setDraft] = useState<Goal>(
    () =>
      goal ?? {
        ...makeGoal(
          data.profile.id,
          subjectId ?? subjects[0]?.id ?? '',
          stage.firstGoal,
          '',
          null,
          stage.routine,
        ),
        sections: [],
      },
  );
  const [mode, setMode] = useState<'list' | 'paste'>('list'),
    [touched, setTouched] = useState(false),
    [error, setError] = useState(''),
    [asking, setAsking] = useState(false);
  const set = (patch: Partial<Goal>) => setDraft((d) => ({ ...d, ...patch }));
  const setSections = (sections: Section[]) => {
    setTouched(true);
    set({ sections });
  };
  const sub = subject(draft.subjectId),
    scale = scaleById(data.profile.scaleId),
    books = sub?.books ?? [];
  const typeName = (x: GoalType) => (x === 'exam' ? stage.examWord : t.goalType[x]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    let sections = tidy(draft.sections);
    const empty = !sections.some((x) => x.steps.some((y) => !y.archived));
    if (empty) sections = [...sections, ...templateSections(draft.type, newId, stage.routine)];
    const { typeLabel, windowText, startsOn, ...rest } = draft;
    const next: Goal = {
      ...rest,
      title:
        draft.title.trim() ||
        defaultTitle(draft.type, sub?.name ?? '', typeLabel?.trim() || stage.examWord),
      target: draft.target.trim(),
      source: draft.source.trim(),
      sections,
      placeholder: empty || (draft.placeholder && !touched),
      ...(typeLabel?.trim() ? { typeLabel: typeLabel.trim() } : {}),
      ...(windowText?.trim() ? { windowText: windowText.trim() } : {}),
      ...(startsOn ? { startsOn } : {}),
    };
    if (!withinLimits(sections) || !goalSchema.safeParse(next).success) {
      setError(t.editor.tooBig);
      return;
    }
    await attempt(saveGoal(next));
    onClose(next.id);
  };
  const share = () =>
    void saveFile(
      `${fileSafe(draft.title)}.lernpfad.json`,
      exportPath(goal!, sub!, data.profile.grade),
    );

  return (
    <Dialog
      title={goal ? t.editor.editTitle : t.editor.newTitle}
      onClose={() => onClose()}
      dismissable={false}
    >
      <form className={shared.stack} onSubmit={(e) => void submit(e)}>
        <div className={shared.grid}>
          <label className={shared.field}>
            {t.editor.subject}
            <select value={draft.subjectId} onChange={(e) => set({ subjectId: e.target.value })}>
              {subjects.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <label className={shared.field}>
            {t.editor.type}
            <select
              value={draft.type}
              onChange={(e) => {
                const type = e.target.value as GoalType;
                set({ type, repeat: type === 'routine' ? 'daily' : 'once' });
              }}
            >
              {TYPES.map((x) => (
                <option key={x} value={x}>
                  {typeName(x)}
                </option>
              ))}
            </select>
          </label>
          {draft.type === 'routine' ? (
            <>
              <label className={shared.field}>
                {t.editor.repeat}
                <select
                  value={draft.repeat}
                  onChange={(e) => set({ repeat: e.target.value as Repeat })}
                >
                  {REPEATS.map((x) => (
                    <option key={x} value={x}>
                      {t.repeat[x]}
                    </option>
                  ))}
                </select>
              </label>
              <label className={shared.field}>
                {t.editor.startsOn}
                <input
                  type="date"
                  value={draft.startsOn ?? ''}
                  onChange={(e) => set({ startsOn: e.target.value })}
                />
              </label>
            </>
          ) : (
            <label className={shared.field}>
              {t.editor.date}
              <input
                type="date"
                value={draft.date ?? ''}
                onChange={(e) => set({ date: e.target.value || null })}
              />
            </label>
          )}
          <label className={shared.field}>
            {t.editor.title}
            <input
              value={draft.title}
              maxLength={LIMITS.text}
              placeholder={defaultTitle(draft.type, sub?.name ?? '', stage.examWord)}
              onChange={(e) => set({ title: e.target.value })}
            />
          </label>
        </div>
        <details>
          <summary>{t.editor.details}</summary>
          <div className={shared.grid}>
            <label className={shared.field}>
              {t.editor.typeLabel}
              <input
                value={draft.typeLabel ?? ''}
                maxLength={40}
                placeholder={typeName(draft.type)}
                onChange={(e) => set({ typeLabel: e.target.value })}
              />
            </label>
            {draft.type !== 'routine' && !draft.date && (
              <label className={shared.field}>
                {t.editor.window}
                <input
                  value={draft.windowText ?? ''}
                  maxLength={60}
                  onChange={(e) => set({ windowText: e.target.value })}
                />
              </label>
            )}
            <label className={shared.field}>
              {t.editor.target}
              {scale.values.length ? (
                <select value={draft.target} onChange={(e) => set({ target: e.target.value })}>
                  {[...new Set(['', ...scale.values, draft.target])].map((v) => (
                    <option key={v} value={v}>
                      {v || t.common.none}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={draft.target}
                  maxLength={100}
                  onChange={(e) => set({ target: e.target.value })}
                />
              )}
            </label>
            <label className={shared.field}>
              {t.editor.source}
              <input
                value={draft.source}
                maxLength={LIMITS.text}
                onChange={(e) => set({ source: e.target.value })}
              />
              <span className={shared.help}>
                {neutral ? t.editor.sourceHintNeutral : t.editor.sourceHint}
              </span>
            </label>
          </div>
          <label className={shared.check}>
            <input
              type="checkbox"
              checked={draft.provisional}
              onChange={(e) => set({ provisional: e.target.checked })}
            />
            {t.editor.provisional}
          </label>
          <label className={shared.check}>
            <input
              type="checkbox"
              checked={draft.locked}
              onChange={(e) => set({ locked: e.target.checked })}
            />
            {t.editor.locked}
          </label>
        </details>

        <div className={shared.row}>
          <h3>{t.editor.checklist}</h3>
          <button
            type="button"
            className={shared.chip}
            aria-pressed={mode === 'list'}
            onClick={() => setMode('list')}
          >
            {t.editor.list}
          </button>
          <button
            type="button"
            className={shared.chip}
            aria-pressed={mode === 'paste'}
            onClick={() => setMode('paste')}
          >
            {t.editor.paste}
          </button>
        </div>
        {draft.sections.length === 0 && <p className={shared.help}>{t.editor.emptyList}</p>}
        {mode === 'list' ? (
          <ChecklistEditor sections={draft.sections} books={books} onChange={setSections} />
        ) : (
          <PasteEditor
            sections={draft.sections}
            books={books}
            onApply={(x) => {
              setSections(x);
              setMode('list');
            }}
          />
        )}

        {error && (
          <p className={shared.error} role="alert">
            {error}
          </p>
        )}
        <div className={`${shared.end} ${s.actions}`}>
          <button type="button" className={shared.btn} onClick={() => onClose()}>
            {t.common.cancel}
          </button>
          <button type="submit" className={shared.primary} disabled={mode === 'paste' || !sub}>
            {t.common.save}
          </button>
        </div>
      </form>
      {goal && sub && (
        <section className={s.more}>
          <p className={shared.help}>
            {neutral ? t.editor.exportNoteNeutral : t.editor.exportNote}
          </p>
          <div className={shared.row}>
            <button type="button" className={shared.btn} onClick={share}>
              {t.editor.export}
            </button>
            <button
              type="button"
              className={shared.btn}
              onClick={() => {
                void attempt(setGoalDone(goal.id, goal.doneAt === undefined));
                onClose(goal.id);
              }}
            >
              {goal.doneAt === undefined ? t.goals.markDone : t.goals.reopen}
            </button>
            <button type="button" className={shared.danger} onClick={() => setAsking(true)}>
              {t.editor.delete}
            </button>
          </div>
        </section>
      )}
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
                void attempt(deleteGoal(goal!.id));
                onClose();
              }}
            >
              {t.common.delete}
            </button>
          </div>
        </Dialog>
      )}
    </Dialog>
  );
}
