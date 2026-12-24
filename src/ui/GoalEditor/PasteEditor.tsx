import { useWords } from '../../app/context.ts';
import { useState } from 'react';
import { newId } from '../../db/newId.ts';
import { LIMITS, withinLimits } from '../../db/schema.ts';
import { mergeChecklist, parseChecklist, sectionsToText } from '../../domain/checklist.ts';
import { takeLine } from '../../domain/pasteText.ts';
import type { Book, Section } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import s from './GoalEditor.module.css';

/** Every change goes straight into the draft, so switching to the list or saving never loses text. */
export function PasteEditor({
  sections,
  books,
  onChange,
}: {
  sections: Section[];
  books: readonly Book[];
  onChange: (s: Section[]) => void;
}) {
  // The checklist as it was before pasting: every new version of the text is matched against it.
  const [before] = useState(sections);
  const words = useWords(t.editor);
  const read = (text: string) => {
    const { sections: parsed, asides } = parseChecklist(text, books, newId);
    return { text, asides, merge: mergeChecklist(before, parsed) };
  };
  const [{ text, asides, merge }, setPasted] = useState(() => read(sectionsToText(before)));
  const change = (next: string) => {
    const pasted = read(next);
    setPasted(pasted);
    onChange(pasted.merge.sections);
  };
  return (
    <div className={shared.stack}>
      <p className={shared.help}>{words.pasteHelp}</p>
      <details>
        <summary>{t.editor.pasteFormat}</summary>
        <p className={shared.help}>{words.pasteFormatHelp}</p>
      </details>
      <label className={shared.field}>
        {t.editor.pasteLabel}
        <textarea
          value={text}
          maxLength={LIMITS.pasteChars}
          onChange={(e) => change(e.target.value)}
        />
      </label>
      {withinLimits(merge.sections) ? (
        <>
          <p role="status">
            <b>{t.editor.merge(merge.kept, merge.added, merge.removed)}</b>
          </p>
          {asides.length > 0 && (
            <section className={s.preview} aria-label={t.editor.asides}>
              <h4>{t.editor.asides}</h4>
              <ul>
                {asides.map((x) => (
                  <li key={x.line} className={s.line}>
                    <span>{x.text}</span>
                    <button
                      type="button"
                      className={shared.ghost}
                      aria-label={t.editor.which(t.editor.takeLine, x.text)}
                      onClick={() => change(takeLine(text, x.line))}
                    >
                      {t.editor.takeLine}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className={s.preview} aria-label={t.editor.preview}>
            <h4>{t.editor.preview}</h4>
            {merge.sections.map((x) => (
              <div key={x.id}>
                <b>{x.title}</b>
                <ol>
                  {x.steps.map((y) => (
                    <li key={y.id}>
                      {y.title}
                      <small>
                        {y.tasks.map((k) => (k.book ? `${k.book}: ${k.text}` : k.text)).join(' · ')}
                      </small>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </section>
        </>
      ) : (
        <p className={shared.error} role="alert">
          {t.goalError.size}
        </p>
      )}
    </div>
  );
}
