import IconPlus from '@tabler/icons-react/icons/IconPlus';
import type { ReactNode } from 'react';
import { newId } from '../../db/newId.ts';
import { STEP_KINDS } from '../../domain/checklist.ts';
import type { Book, Section, Step, StepKind, Task } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import { EditableList } from './EditableList.tsx';
import s from './GoalEditor.module.css';

const max = 500;
const isArchived = (x: { archived?: boolean }) => !!x.archived;
const AddButton = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" className={shared.ghost} onClick={onClick}>
    <IconPlus size={18} aria-hidden />
    {label}
  </button>
);

function Tasks({
  step,
  books,
  onChange,
}: {
  step: Step;
  books: readonly Book[];
  onChange: (tasks: Task[]) => void;
}) {
  return (
    <ul className={s.tasks}>
      <EditableList
        items={step.tasks}
        onChange={onChange}
        what={t.editor.task}
        name={(x) => x.text}
        hidden={isArchived}
      >
        {(x, set, tools) => (
          <div className={s.task}>
            <input
              className={shared.input}
              value={x.text}
              maxLength={max}
              aria-label={t.editor.task}
              onChange={(e) => set({ text: e.target.value })}
            />
            {books.length > 0 && (
              <select
                className={shared.input}
                value={x.book ?? ''}
                aria-label={t.editor.book}
                onChange={(e) => set({ book: e.target.value || undefined })}
              >
                <option value="">{t.editor.book}</option>
                {[...new Set([...books.map((b) => b.title), ...(x.book ? [x.book] : [])])].map(
                  (b) => (
                    <option key={b}>{b}</option>
                  ),
                )}
              </select>
            )}
            <input
              className={shared.input}
              type="number"
              min={1}
              max={600}
              value={x.minutes ?? ''}
              placeholder={t.editor.minutes}
              aria-label={t.editor.minutes}
              onChange={(e) =>
                set({
                  minutes:
                    Math.min(600, Math.max(0, Math.round(Number(e.target.value)))) || undefined,
                })
              }
            />
            {tools}
          </div>
        )}
      </EditableList>
      <li>
        <AddButton
          label={t.editor.addTask}
          onClick={() => onChange([...step.tasks, { id: newId(), text: '' }])}
        />
      </li>
    </ul>
  );
}

function StepRow({
  step,
  set,
  tools,
  books,
}: {
  step: Step;
  set: (patch: Partial<Step>) => void;
  tools: ReactNode;
  books: readonly Book[];
}) {
  return (
    <div className={s.step}>
      <div className={s.line}>
        <input
          className={shared.input}
          value={step.title}
          maxLength={max}
          aria-label={t.editor.step}
          placeholder={t.editor.step}
          onChange={(e) => set({ title: e.target.value })}
        />
        {tools}
      </div>
      <Tasks step={step} books={books} onChange={(tasks) => set({ tasks })} />
      <details>
        <summary>{t.editor.details}</summary>
        <div className={shared.grid}>
          <label className={shared.field}>
            {t.editor.kind}
            <select value={step.kind} onChange={(e) => set({ kind: e.target.value as StepKind })}>
              {STEP_KINDS.map((k) => (
                <option key={k} value={k}>
                  {t.stepKind[k]}
                </option>
              ))}
            </select>
          </label>
          <label className={shared.field}>
            {t.editor.example}
            <input
              value={step.example ?? ''}
              maxLength={max}
              onChange={(e) => set({ example: e.target.value })}
            />
          </label>
          <label className={shared.field}>
            {t.editor.hint}
            <input
              value={step.hint ?? ''}
              maxLength={max}
              onChange={(e) => set({ hint: e.target.value })}
            />
          </label>
          <label className={shared.check}>
            <input
              type="checkbox"
              checked={!!step.hidden}
              onChange={(e) => set({ hidden: e.target.checked })}
            />
            {t.editor.hidden}
          </label>
        </div>
      </details>
    </div>
  );
}

export function ChecklistEditor({
  sections,
  books,
  onChange,
}: {
  sections: Section[];
  books: readonly Book[];
  onChange: (s: Section[]) => void;
}) {
  return (
    <ol className={shared.stack}>
      <EditableList
        items={sections}
        onChange={onChange}
        what={t.editor.section}
        name={(x) => x.title}
      >
        {(x, set, tools) => (
          <div className={s.section}>
            <div className={s.line}>
              <input
                className={shared.input}
                value={x.title}
                maxLength={max}
                aria-label={t.editor.section}
                placeholder={t.editor.section}
                onChange={(e) => set({ title: e.target.value })}
              />
              {tools}
            </div>
            <label className={shared.field}>
              {t.editor.sectionDay}
              <input
                type="date"
                value={x.day ?? ''}
                onChange={(e) => set({ day: e.target.value || undefined })}
              />
            </label>
            <ol className={shared.stack}>
              <EditableList
                items={x.steps}
                onChange={(steps) => set({ steps })}
                what={t.editor.step}
                name={(y) => y.title}
                hidden={isArchived}
              >
                {(y, setStep, stepTools) => (
                  <StepRow step={y} set={setStep} tools={stepTools} books={books} />
                )}
              </EditableList>
              <li>
                <AddButton
                  label={t.editor.addStep}
                  onClick={() =>
                    set({
                      steps: [...x.steps, { id: newId(), title: '', kind: 'learn', tasks: [] }],
                    })
                  }
                />
              </li>
            </ol>
          </div>
        )}
      </EditableList>
      <li>
        <AddButton
          label={t.editor.addSection}
          onClick={() =>
            onChange([
              ...sections,
              {
                id: newId(),
                title: '',
                steps: [{ id: newId(), title: '', kind: 'learn', tasks: [] }],
              },
            ])
          }
        />
      </li>
    </ol>
  );
}
