import type { ReactNode } from 'react';
import { sectionsOf } from '../../db/pack.ts';
import type { Pack, PackGoal, PackSubject } from '../../db/packSchema.ts';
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
export type Line = (text: string) => ReactNode;
/** Plain text, with a word highlighted where the sender looks for it. */
export const lineWith =
  (word: string): Line =>
  (text) =>
    marked(text, word);

/** Every step and task of one test or routine, below its title. */
export function GoalDetails({ goal, line }: { goal: PackGoal; line: Line }) {
  const { typeLabel, repeat = 'once', week, perWeek } = goal;
  const often = perWeek ? t.packView.perWeek(perWeek) : repeat !== 'once' && t.repeat[repeat];
  return (
    <>
      <p className={shared.help}>
        {line(typeLabel || t.goalType[goal.type])}
        {often && `, ${often}`}
        {week && `, ${t.packView.week(week)}`}
      </p>
      {goal.source && <p className={shared.help}>{line(t.goals.source(goal.source))}</p>}
      {sectionsOf(goal).map((section, i) => (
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
    </>
  );
}

/** Such as ["2 Tests", "1 Routine"]. */
export function counted(goals: readonly PackGoal[], titles = 0): string[] {
  const of = (type: PackGoal['type']) => goals.filter((g) => g.type === type).length;
  const projects = of('project'),
    routines = of('routine');
  const parts = [
    [goals.length - projects - routines, t.packView.tests],
    [projects, t.packView.projects],
    [routines, t.packView.routines],
    [titles, t.packView.topics],
  ] as const;
  return parts.flatMap(([n, say]) => (n ? [say(n)] : []));
}

/** The name of a subject and what it holds. One with only books holds nothing to count. */
export function SubjectTitle({ subject, line }: { subject: PackSubject; line: Line }) {
  const { name, topics, goals } = subject;
  const titles = topics?.books.reduce((sum, b) => sum + b.topics.length, 0);
  const holds = counted(goals, titles).join(', ');
  return (
    <>
      <b>{name ? line(name) : t.packView.noSubject}</b>
      {holds && `: ${holds}`}
    </>
  );
}

export function Books({ subject: { books = [] }, line }: { subject: PackSubject; line: Line }) {
  if (!books.length) return null;
  return (
    <p className={shared.help}>
      {t.packView.books}: {line(books.map((b) => b.title).join(', '))}
    </p>
  );
}

export function Topics({ subject: { topics }, line }: { subject: PackSubject; line: Line }) {
  return topics?.books.map((book, i) => (
    <section key={i}>
      {book.textbook && <h3>{line(book.textbook)}</h3>}
      <ul className={s.tasks}>
        {book.topics.map((topic, j) => (
          <li key={j}>{line(topic)}</li>
        ))}
      </ul>
    </section>
  ));
}

function Subject({ subject, open, line }: { subject: PackSubject; open: boolean; line: Line }) {
  return (
    <details open={open}>
      <summary className={s.summary}>
        <SubjectTitle subject={subject} line={line} />
      </summary>
      <div className={`${shared.stack} ${s.inside}`}>
        <Books subject={subject} line={line} />
        {subject.goals.map((goal, i) => (
          <details key={i} open={open}>
            <summary className={s.summary}>
              <b>{line(goal.title)}</b>
            </summary>
            <GoalDetails goal={goal} line={line} />
          </details>
        ))}
        <Topics subject={subject} line={line} />
      </div>
    </details>
  );
}

/** Every line of a pack, as plain text. The sender and the receiver see the same. */
export function PackPreview({ pack, word = '' }: { pack: Pack; word?: string }) {
  const { grade: forGrade, title, subjects } = pack;
  const line = lineWith(word);
  const single = subjects.reduce((sum, x) => sum + x.goals.length, 0) === 1;
  return (
    <div className={`${shared.panel} ${shared.stack} ${s.preview}`}>
      {!single && (
        <p>
          <b>{line(title)}</b>
        </p>
      )}
      {forGrade && <p className={shared.help}>{t.importPath.forGrade(forGrade)}</p>}
      {subjects.map((subject, i) => (
        <Subject key={i} subject={subject} open={single} line={line} />
      ))}
    </div>
  );
}
