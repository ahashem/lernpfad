import { newId } from '../../db/newId.ts';
import { isTicked, toggleTopic } from '../../domain/suggestions.ts';
import type { Section } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import s from './GoalEditor.module.css';

/** Suggested topics to tick. Each ticked one is a normal step of the test. */
export function SuggestionList({
  list: { topics, ordered },
  sections,
  saved,
  onChange,
}: {
  list: { topics: string[]; ordered: boolean };
  sections: Section[];
  saved: readonly Section[];
  onChange: (s: Section[]) => void;
}) {
  const options = { topics, saved, heading: t.editor.suggestSection, newId };
  return (
    <div className={shared.stack}>
      <p className={s.preview}>
        <b>{t.editor.suggestFrom}</b> {t.editor.suggestFor}
      </p>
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
