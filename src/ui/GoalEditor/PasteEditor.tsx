import { useMemo, useState } from 'react';
import { newId } from '../../db/actions.ts';
import { mergeChecklist, parseChecklist, sectionsToText } from '../../domain/checklist.ts';
import type { Book, Section } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import s from './GoalEditor.module.css';

export function PasteEditor({
  sections,
  books,
  onApply,
}: {
  sections: Section[];
  books: readonly Book[];
  onApply: (s: Section[]) => void;
}) {
  const [text, setText] = useState(() => sectionsToText(sections));
  const merge = useMemo(
    () => mergeChecklist(sections, parseChecklist(text, books, newId)),
    [text, sections, books],
  );
  return (
    <div className={shared.stack}>
      <p className={shared.help}>{t.editor.pasteHelp}</p>
      <label className={shared.field}>
        {t.editor.pasteLabel}
        <textarea value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <p role="status">
        <b>{t.editor.merge(merge.kept, merge.added, merge.removed)}</b>
      </p>
      <section className={s.preview} aria-label={t.editor.preview}>
        <h4>{t.editor.preview}</h4>
        {merge.sections.map((x) => (
          <div key={x.id}>
            <b>{x.title}</b>
            <ol>
              {x.steps.map((y) => (
                <li key={y.id}>
                  {y.title}
                  {y.tasks.length > 0 && (
                    <small>
                      {y.tasks.map((k) => (k.book ? `${k.book}: ${k.text}` : k.text)).join(' · ')}
                    </small>
                  )}
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>
      <div className={shared.end}>
        <button type="button" className={shared.btn} onClick={() => onApply(merge.sections)}>
          {t.editor.apply}
        </button>
      </div>
    </div>
  );
}
