import { useState } from 'react';
import { useApp } from '../../app/context.ts';
import { tickList } from '../../domain/suggestions.ts';
import type { Goal, Section, Subject } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import { ChecklistEditor } from './ChecklistEditor.tsx';
import { PasteEditor } from './PasteEditor.tsx';
import { SuggestionList } from './SuggestionList.tsx';

/** The ways to fill in the checklist: edit the list, paste a text or tick suggested topics. */
export function ChecklistField({
  draft,
  saved,
  subject,
  touched,
  onChange,
  onUntouched,
}: {
  draft: Goal;
  saved: Section[];
  subject: Subject | undefined;
  touched: boolean;
  onChange: (s: Section[]) => void;
  onUntouched: (s: Section[]) => void;
}) {
  const { data } = useApp();
  const [mode, setMode] = useState<'list' | 'paste' | 'suggest'>('list');
  const books = subject?.books ?? [];
  const suggestions = subject && tickList(data.profile, subject.key, draft.type);
  // The subject or type can change while the suggestions are open.
  const view = mode === 'suggest' && !suggestions ? 'list' : mode;
  const modes = ['list', 'paste', ...(suggestions ? (['suggest'] as const) : [])] as const;
  // Pasted or ticked topics replace the general template instead of adding to it.
  const own = draft.placeholder && !touched ? [] : draft.sections;
  const setTicked = (sections: Section[]) => {
    // Nothing ticked after all: the general steps stay, with their IDs and progress.
    if (!sections.length && draft.placeholder) onUntouched(saved);
    else onChange(sections);
  };
  return (
    <>
      <div className={shared.row}>
        <h3>{t.editor.checklist}</h3>
        {modes.map((x) => (
          <button
            key={x}
            type="button"
            className={shared.chip}
            aria-pressed={view === x}
            onClick={() => setMode(x)}
          >
            {t.editor[x]}
          </button>
        ))}
      </div>
      {draft.sections.length === 0 && view !== 'suggest' && (
        <p className={shared.help}>{t.editor.emptyList}</p>
      )}
      {view === 'list' && (
        <ChecklistEditor sections={draft.sections} books={books} onChange={onChange} />
      )}
      {view === 'paste' && <PasteEditor sections={own} books={books} onChange={onChange} />}
      {view === 'suggest' && suggestions && (
        <SuggestionList list={suggestions} sections={own} saved={saved} onChange={setTicked} />
      )}
    </>
  );
}
