import { useState } from 'react';
import { useApp, useWords } from '../../app/context.ts';
import { tickList } from '../../domain/suggestions.ts';
import type { Goal, Section, Subject } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import { ChecklistEditor } from './ChecklistEditor.tsx';
import { PasteEditor } from './PasteEditor.tsx';
import { SuggestionList } from './SuggestionList.tsx';

export type Mode = 'list' | 'paste' | 'suggest';

/** The dialog is not open yet when the row is drawn, so it scrolls a frame later. */
const reveal = (el: HTMLElement | null) => {
  if (el) requestAnimationFrame(() => el.scrollIntoView());
};

function Modes({
  scroll,
  suggest,
  view,
  onChange,
}: {
  /** Brings the row into view, for a dialog opened at one of the ways. */
  scroll: boolean;
  suggest: boolean;
  view: Mode;
  onChange: (m: Mode) => void;
}) {
  const modes: Mode[] = suggest ? ['list', 'paste', 'suggest'] : ['list', 'paste'];
  return (
    <div className={shared.row} ref={scroll ? reveal : undefined}>
      <h3>{t.editor.checklist}</h3>
      {modes.map((x) => (
        <button
          key={x}
          type="button"
          className={shared.chip}
          aria-pressed={view === x}
          onClick={() => onChange(x)}
        >
          {t.editor[x]}
        </button>
      ))}
    </div>
  );
}

/** The ways to fill in the checklist: edit the list, paste a text or tick suggested topics. */
export function ChecklistField({
  draft,
  saved,
  subject,
  touched,
  startOn,
  onChange,
  onUntouched,
}: {
  draft: Goal;
  saved: Section[];
  subject: Subject | undefined;
  touched: boolean;
  startOn: Mode;
  onChange: (s: Section[]) => void;
  onUntouched: (s: Section[]) => void;
}) {
  const { suggestions } = useApp();
  const [mode, setMode] = useState(startOn);
  const words = useWords(t.editor);
  const books = subject?.books ?? [];
  const ticks = subject && tickList(suggestions, subject, draft.type);
  // The subject or type can change while the suggestions are open.
  const view = mode === 'suggest' && !ticks ? 'list' : mode;
  // Pasted or ticked topics replace the general template instead of adding to it.
  const own = draft.placeholder && !touched ? [] : draft.sections;
  const setTicked = (sections: Section[]) => {
    // Nothing ticked after all: the general steps stay, with their IDs and progress.
    if (!sections.length && draft.placeholder) onUntouched(saved);
    else onChange(sections);
  };
  return (
    <>
      <Modes scroll={startOn !== 'list'} suggest={!!ticks} view={view} onChange={setMode} />
      {draft.sections.length === 0 && view !== 'suggest' && (
        <p className={shared.help}>{words.emptyList}</p>
      )}
      {view === 'list' && (
        <ChecklistEditor sections={draft.sections} books={books} onChange={onChange} />
      )}
      {view === 'paste' && <PasteEditor sections={own} books={books} onChange={onChange} />}
      {view === 'suggest' && subject && ticks && (
        <SuggestionList
          key={subject.id}
          subject={subject}
          list={ticks}
          sections={own}
          saved={saved}
          onChange={setTicked}
          onOwn={() => setMode('list')}
        />
      )}
    </>
  );
}
