import { useState } from 'react';
import { useApp, useWords } from '../../app/context.ts';
import { attempt } from '../../app/feedback.ts';
import { newId } from '../../db/newId.ts';
import { changeSubject } from '../../db/subjects.ts';
import { schoolTypeOf } from '../../domain/schoolType.ts';
import { isTicked, toggleTopic, withTextbook, type TickList } from '../../domain/suggestions.ts';
import type { Section, Subject } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import s from './GoalEditor.module.css';

/** Suggested topics to tick. Each ticked one is a normal step of the test. */
export function SuggestionList({
  subject,
  list: { ordered, textbooks, chosen },
  sections,
  saved,
  onChange,
  onOwn,
}: {
  subject: Subject;
  list: TickList;
  sections: Section[];
  saved: readonly Section[];
  onChange: (s: Section[]) => void;
  onOwn: () => void;
}) {
  const { profile } = useApp().data,
    [changing, setChanging] = useState(false);
  const words = useWords(t.editor);
  const choose = async (title: string) => {
    const saved = changeSubject(subject.id, (s) => ({
      books: withTextbook(s.books, textbooks, title),
    }));
    if (await attempt(saved)) setChanging(false);
  };
  if (!chosen || changing)
    return (
      <div className={shared.stack}>
        <h4>{words.bookAsk(subject.name)}</h4>
        {textbooks.map((title) => (
          <button
            key={title}
            type="button"
            className={shared.btn}
            onClick={() => void attempt(choose(title))}
          >
            {title}
          </button>
        ))}
        <p className={shared.help}>{t.editor.bookKept}</p>
        <button type="button" className={shared.ghost} onClick={onOwn}>
          {t.editor.bookOther}
        </button>
      </div>
    );
  const { textbook, topics } = chosen;
  const options = { topics, saved, heading: t.editor.suggestSection, newId };
  return (
    <div className={shared.stack}>
      <p className={s.preview}>
        <b>{words.suggestFrom}</b> {words.suggestFor(t.schoolType.forTopics[schoolTypeOf(profile)])}
      </p>
      {textbook && (
        <div className={shared.row}>
          <span>{textbook}</span>
          <button type="button" className={shared.ghost} onClick={() => setChanging(true)}>
            {t.editor.bookChange}
          </button>
        </div>
      )}
      {ordered && <p className={shared.help}>{t.editor.suggestOrder}</p>}
      <ul className={shared.stack}>
        {topics.map((topic) => (
          <li key={topic}>
            <label className={shared.check}>
              <input
                type="checkbox"
                checked={isTicked(sections, topic)}
                onChange={() => onChange(toggleTopic(sections, topic, options))}
              />
              {topic}
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
