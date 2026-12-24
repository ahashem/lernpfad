import { useState } from 'react';
import { useApp, useWords } from '../../app/context.ts';
import { toast } from '../../app/feedback.ts';
import { SUBJECTS, type SubjectKey } from '../../config/subjects.ts';
import { dueDay, isOver } from '../../domain/progress.ts';
import { schoolTypeOf, schoolTypes } from '../../domain/schoolType.ts';
import { tickList } from '../../domain/suggestions.ts';
import type { Goal, ID, Subject, Suggestions } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { GoalEditor } from '../../ui/GoalEditor/GoalEditor.tsx';
import { subjectVar } from '../../ui/Icon/SubjectIcon.tsx';
import shared from '../../ui/shared.module.css';
import s from './Settings.module.css';

/** Opens a test of this subject, or a new one, with the topics ready to tick. */
function Use({ subject }: { subject: Subject }) {
  const { data, ctx } = useApp();
  const [picked, setPicked] = useState<ID | null>(null),
    [editing, setEditing] = useState<{ goal: Goal | null } | null>(null);
  // The nearest one first, and those without a day at the end.
  const ahead = data.goals
    .filter((g) => g.subjectId === subject.id && g.type === 'exam' && !isOver(g, ctx.today))
    .sort((a, b) => (dueDay(a) ?? '9').localeCompare(dueDay(b) ?? '9'));
  const choice = picked ?? ahead[0]?.id ?? '';
  return (
    <div className={shared.stack}>
      {ahead.length > 0 && (
        <label className={shared.field}>
          {t.expected.which}
          <select value={choice} onChange={(e) => setPicked(e.target.value)}>
            {ahead.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
            <option value="">{t.expected.other}</option>
          </select>
        </label>
      )}
      <div>
        <button
          type="button"
          className={shared.btn}
          onClick={() => setEditing({ goal: ahead.find((g) => g.id === choice) ?? null })}
        >
          {t.packsPage.pick}
        </button>
      </div>
      {editing && (
        <GoalEditor
          goal={editing.goal}
          subjectId={subject.id}
          newType="exam"
          startOn="suggest"
          onClose={(saved) => {
            setEditing(null);
            if (saved) toast(t.packsPage.saved);
          }}
        />
      )}
    </div>
  );
}

function SubjectPack({ subjectKey, pack }: { subjectKey: SubjectKey; pack: Suggestions }) {
  const { data, suggestions } = useApp();
  const words = useWords(t.packsPage);
  const subject = data.subjects.find((x) => x.key === subjectKey && !x.archived);
  // Where the child's textbook is known, the lists for other books only get in the way.
  const chosen = tickList(suggestions, subject ?? { key: subjectKey, books: [] }, 'exam')?.chosen;
  return (
    <details className={s.subject} style={subject && subjectVar(subject.color)}>
      <summary>{subject?.name ?? t.subject[subjectKey][0]}</summary>
      <div className={s.body}>
        {(chosen ? [chosen] : pack.books).map(({ textbook, topics }) => (
          <div key={textbook}>
            {textbook && <h4>{textbook}</h4>}
            <ul className={shared.stack}>
              {topics.map((topic) => (
                <li key={topic}>{topic}</li>
              ))}
            </ul>
          </div>
        ))}
        {subject ? <Use subject={subject} /> : <p className={shared.help}>{words.addSubject}</p>}
      </div>
    </details>
  );
}

/** The suggested topics that fit this child's grade and state. */
export function OfficialPacks() {
  const { data, suggestions } = useApp();
  const words = useWords(t.packsPage),
    editor = useWords(t.editor);
  const offered = SUBJECTS.flatMap(({ key }) => {
    const pack = suggestions.get(key);
    return pack ? [{ key, pack }] : [];
  });
  const { profile } = data;
  // Asked for again when the answer no longer fits the grade, as after the Grundschule.
  const choices = schoolTypes(profile),
    ask = choices.length > 0 && !choices.some((x) => x === profile.schoolType);
  const hint = ask && <p className={shared.help}>{words.unanswered}</p>;
  if (offered.length === 0)
    return (
      <>
        <p>{t.packsPage.none(profile.nickname)}</p>
        {hint}
      </>
    );
  return (
    <>
      <p>
        <b>{editor.suggestFrom}</b>{' '}
        {t.packsPage.officialFor(t.schoolType.forTopics[schoolTypeOf(profile)])}
      </p>
      {hint}
      {offered.map(({ key, pack }) => (
        <SubjectPack key={key} subjectKey={key} pack={pack} />
      ))}
    </>
  );
}
