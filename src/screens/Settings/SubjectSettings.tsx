import IconArrowDown from '@tabler/icons-react/icons/IconArrowDown';
import IconArrowUp from '@tabler/icons-react/icons/IconArrowUp';
import IconTrash from '@tabler/icons-react/icons/IconTrash';
import { useState } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt } from '../../app/feedback.ts';
import { SUGGESTIONS, type SubjectKey } from '../../config/subjects.ts';
import { addSubject, changeSubject, makeSubject, moveSubject } from '../../db/subjects.ts';
import { SWATCHES, type Subject } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { SubjectGlyph, SubjectIcon, subjectVar } from '../../ui/Icon/SubjectIcon.tsx';
import { SUBJECT_ICONS } from '../../ui/Icon/subjectIcons.ts';
import shared from '../../ui/shared.module.css';
import s from './Settings.module.css';

function SubjectRow({ subject, first, last }: { subject: Subject; first: boolean; last: boolean }) {
  const { data } = useApp();
  const [book, setBook] = useState('');
  const change = (make: (s: Subject) => Partial<Subject>) =>
    void attempt(changeSubject(subject.id, make));
  const save = (patch: Partial<Subject>) => change(() => patch);
  const move = (by: -1 | 1) => void attempt(moveSubject(data.profile.id, subject.id, by));
  const rename = (key: 'name' | 'short') => (e: React.FocusEvent<HTMLInputElement>) => {
    const v = e.target.value.trim();
    if (v && v !== subject[key]) save({ [key]: v });
    else e.target.value = subject[key];
  };
  return (
    <details className={s.subject} style={subjectVar(subject.color)}>
      <summary>
        <SubjectIcon icon={subject.icon} />
        {subject.name}
      </summary>
      <div className={s.body}>
        <div className={shared.grid}>
          <label className={shared.field}>
            {t.settings.name}
            <input defaultValue={subject.name} maxLength={40} onBlur={rename('name')} />
          </label>
          <label className={shared.field}>
            {t.settings.short}
            <input defaultValue={subject.short} maxLength={8} onBlur={rename('short')} />
          </label>
        </div>
        <div className={shared.row}>
          <button
            type="button"
            className={shared.icon}
            disabled={first}
            aria-label={`${subject.name}, ${t.common.up}`}
            onClick={() => move(-1)}
          >
            <IconArrowUp size={20} aria-hidden />
          </button>
          <button
            type="button"
            className={shared.icon}
            disabled={last}
            aria-label={`${subject.name}, ${t.common.down}`}
            onClick={() => move(1)}
          >
            <IconArrowDown size={20} aria-hidden />
          </button>
          <button type="button" className={shared.btn} onClick={() => save({ archived: true })}>
            {t.settings.archive}
          </button>
        </div>
        <h4>{t.settings.color}</h4>
        <div className={s.swatches}>
          {SWATCHES.map((c) => (
            <button
              key={c}
              type="button"
              style={subjectVar(c)}
              aria-label={t.swatch[c]}
              aria-pressed={subject.color === c}
              onClick={() => save({ color: c })}
            >
              <span className={s.dot} />
            </button>
          ))}
        </div>
        <h4>{t.settings.icon}</h4>
        <div className={s.swatches}>
          {Object.keys(SUBJECT_ICONS).map((i) => (
            <button
              key={i}
              type="button"
              aria-label={t.icon[i]}
              aria-pressed={subject.icon === i}
              onClick={() => save({ icon: i })}
            >
              <SubjectGlyph icon={i} size={24} />
            </button>
          ))}
        </div>
        <h4>{t.settings.books}</h4>
        <ul>
          {subject.books.map((b) => (
            <li key={b.title} className={shared.row}>
              <span>{b.title}</span>
              <button
                type="button"
                className={shared.icon}
                aria-label={`${b.title}, ${t.common.remove}`}
                onClick={() =>
                  change((s) => ({ books: s.books.filter((x) => x.title !== b.title) }))
                }
              >
                <IconTrash size={18} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
        <form
          className={shared.row}
          onSubmit={(e) => {
            e.preventDefault();
            const title = book.trim();
            if (title && !subject.books.some((b) => b.title === title))
              change((s) => ({ books: [...s.books, { title, kind: '' }] }));
            setBook('');
          }}
        >
          <label className={shared.field}>
            {t.settings.bookTitle}
            <input value={book} maxLength={60} onChange={(e) => setBook(e.target.value)} />
          </label>
          <button type="submit" className={shared.btn}>
            {t.settings.addBook}
          </button>
        </form>
      </div>
    </details>
  );
}

export function SubjectSettings() {
  const { data } = useApp();
  const [own, setOwn] = useState('');
  const { profile, subjects } = data,
    active = subjects.filter((x) => !x.archived),
    archived = subjects.filter((x) => x.archived);
  const add = (source: SubjectKey | { name: string }) =>
    void attempt(addSubject(makeSubject(profile.id, source, subjects)));
  return (
    <>
      {active.map((x, i) => (
        <SubjectRow key={x.id} subject={x} first={i === 0} last={i === active.length - 1} />
      ))}
      {archived.length > 0 && (
        <>
          <h3>{t.settings.archived}</h3>
          <div className={shared.row}>
            {archived.map((x) => (
              <button
                key={x.id}
                type="button"
                className={shared.chip}
                onClick={() => void attempt(changeSubject(x.id, () => ({ archived: false })))}
              >
                {x.name}: {t.settings.unarchive}
              </button>
            ))}
          </div>
        </>
      )}
      <h3>{t.settings.addSubject}</h3>
      <div className={shared.row}>
        {SUGGESTIONS[profile.stage].all
          .filter((k) => !subjects.some((x) => x.key === k))
          .map((k) => (
            <button key={k} type="button" className={shared.chip} onClick={() => add(k)}>
              {t.subject[k][0]}
            </button>
          ))}
      </div>
      <form
        className={shared.row}
        onSubmit={(e) => {
          e.preventDefault();
          if (own.trim()) add({ name: own });
          setOwn('');
        }}
      >
        <label className={shared.field}>
          {t.start.custom}
          <input value={own} maxLength={40} onChange={(e) => setOwn(e.target.value)} />
        </label>
        <button type="submit" className={shared.btn}>
          {t.settings.addSubject}
        </button>
      </form>
    </>
  );
}
