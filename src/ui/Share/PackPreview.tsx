import type { ReactNode } from 'react';
import type { PathGoal } from '../../db/schema.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import s from './Share.module.css';

/** The text with every place of the word highlighted. */
function marked(text: string, word: string): ReactNode {
  if (word.length < 2) return text;
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // With the group, every second part is the word itself.
  return text
    .split(new RegExp(`(${escaped})`, 'iu'))
    .map((part, i) => (i % 2 ? <mark key={`${i}${part}`}>{part}</mark> : part));
}

/** Every line of a shared goal, as plain text. The sender and the receiver see the same. */
export function PackPreview({ goal, word = '' }: { goal: PathGoal; word?: string }) {
  const { grade: forGrade, subjectName = '', typeLabel, repeat = 'once' } = goal;
  const line = (text: string) => marked(text, word);
  return (
    <div className={`${shared.panel} ${shared.stack} ${s.preview}`}>
      <p>
        <b>{line(goal.title)}</b>
      </p>
      <p className={shared.help}>
        {line(typeLabel || t.goalType[goal.type])}
        {subjectName && <>, {line(subjectName)}</>}
        {repeat !== 'once' && `, ${t.repeat[repeat]}`}
        {forGrade && `. ${t.importPath.forGrade(forGrade)}`}
      </p>
      {goal.source && <p className={shared.help}>{line(t.goals.source(goal.source))}</p>}
      {goal.sections.map((section, i) => (
        <section key={i}>
          {section.title && <h3>{line(section.title)}</h3>}
          <ol className={shared.numbered}>
            {section.steps.map((step, j) => (
              <li key={j}>
                <b>{line(step.title)}</b>
                {step.kind !== 'learn' && ` (${t.stepKind[step.kind]})`}
                {step.hidden && ` (${t.editor.hidden})`}
                <ul className={s.tasks}>
                  {step.tasks.map((task, k) => (
                    <li key={k}>
                      {line(task.text)}
                      {task.book && <>, {line(task.book)}</>}
                      {task.minutes && `, ${task.minutes} ${t.editor.minutes}`}
                    </li>
                  ))}
                </ul>
                {step.example && (
                  <p>
                    {t.editor.example}: {line(step.example)}
                  </p>
                )}
                {step.hint && <p>{line(t.step.hint(step.hint))}</p>}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

/** Whether any line of the goal holds the word. */
export const mentions = (goal: PathGoal, word: string): boolean =>
  word.length > 1 && JSON.stringify(goal).toLowerCase().includes(word.toLowerCase());
