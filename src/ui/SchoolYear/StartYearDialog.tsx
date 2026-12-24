import { useState } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt, toast } from '../../app/feedback.ts';
import { saveBackup } from '../../app/saveBackup.ts';
import { MAX_GRADE, stageForGrade, STAGES } from '../../config/stages.ts';
import { SUGGESTIONS } from '../../config/subjects.ts';
import { defaultTitle, makeGoal } from '../../db/goals.ts';
import { startYear } from '../../db/schoolYear.ts';
import { makeSubject } from '../../db/subjects.ts';
import { isOver } from '../../domain/progress.ts';
import { schoolTypes } from '../../domain/schoolType.ts';
import { goalsToShelve } from '../../domain/schoolYear.ts';
import type { ID, SchoolType, Subject } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import shared from '../shared.module.css';
import { SchoolTypeField } from './SchoolTypeField.tsx';
import { StageChanges } from './StageChanges.tsx';

/** Shows everything a new school year changes, already filled in. Nothing happens until it is confirmed. */
export function StartYearDialog({
  schoolYear,
  onClose,
}: {
  schoolYear: string;
  onClose: () => void;
}) {
  const { data, ctx } = useApp();
  const { profile, subjects } = data,
    { grade: now } = profile;
  const [to, setTo] = useState(Math.min(now + 1, MAX_GRADE)),
    [picked, setPicked] = useState<Partial<Record<ID, boolean>>>({}),
    [keep, setKeep] = useState(false),
    [routineIn, setRoutineIn] = useState<ID>(''),
    // After a grade without the question, the child is usually still at the Grundschule.
    // null: "Keine Angabe" was chosen here, which takes an earlier answer back.
    [school, setSchool] = useState<SchoolType | null | undefined>(
      profile.schoolType ?? (schoolTypes(profile).length ? undefined : 'grundschule'),
    );
  const next = { grade: to, region: profile.region },
    offered = schoolTypes(next).find((x) => x === school);

  const isOn = (id: ID, usual: boolean) => picked[id] ?? usual;
  const choices = [
    ...subjects.map((subject) => ({
      id: subject.id,
      name: subject.name,
      on: isOn(subject.id, !subject.archived),
      subject,
    })),
    ...SUGGESTIONS[stageForGrade(to)].all
      .filter((key) => !subjects.some((x) => x.key === key))
      .map((key) => ({ id: key, name: t.subject[key][0], on: isOn(key, false), key })),
  ];
  const chosen = choices.filter((c) => c.on),
    archive = choices
      .filter((c) => 'subject' in c && !c.subject.archived && !c.on)
      .map((c) => c.id),
    revive = chosen.filter((c) => 'subject' in c && c.subject.archived).map((c) => c.id);
  const shelved = goalsToShelve(data, { schoolYear, archive }),
    open = shelved.filter((g) => !isOver(g, ctx.today));
  const hasRoutine = data.goals.some(
    (g) => g.repeat === 'weekly' && !isOver(g, ctx.today) && !shelved.includes(g),
  );

  const chips = (list: typeof choices) => (
    <div className={shared.row}>
      {list.map((c) => (
        <button
          key={c.id}
          type="button"
          className={shared.chip}
          aria-pressed={c.on}
          onClick={() => setPicked({ ...picked, [c.id]: !c.on })}
        >
          {c.name}
        </button>
      ))}
    </div>
  );

  const start = async () => {
    const all: Subject[] = [...subjects];
    for (const c of chosen) if ('key' in c) all.push(makeSubject(profile.id, c.key, all));
    const wanted = chosen.find((c) => c.id === routineIn),
      home = wanted && all.find((s) => s.id === wanted.id || s.key === wanted.id);
    const stage = keep ? profile.stage : stageForGrade(to);
    const routine = home && {
      ...makeGoal(
        {
          profileId: profile.id,
          subjectId: home.id,
          type: 'routine',
          title: defaultTitle('routine', home.name, ''),
          date: null,
        },
        STAGES[stage].routine,
      ),
      repeat: 'weekly' as const,
    };
    await startYear(profile.id, {
      schoolYear,
      grade: to,
      schoolType: school === null ? null : offered,
      useStage: !keep,
      archive,
      revive,
      add: all.slice(subjects.length),
      ...(routine && !hasRoutine ? { routine } : {}),
    });
    toast(t.yearStart.done);
    onClose();
  };
  return (
    <Dialog title={t.yearStart.title(t.schoolYear.name(schoolYear))} onClose={onClose}>
      <div className={shared.stack}>
        <p>{t.yearStart.text}</p>
        <section>
          <h3>{t.yearStart.klasse}</h3>
          <div className={shared.row} role="radiogroup" aria-label={t.yearStart.klasse}>
            {[now, now + 1, now + 2]
              .filter((g) => g <= MAX_GRADE)
              .map((g) => (
                <button
                  key={g}
                  type="button"
                  role="radio"
                  aria-checked={g === to}
                  className={shared.chip}
                  onClick={() => setTo(g)}
                >
                  {g === now ? t.yearStart.keepGrade(t.gradeName(g)) : t.gradeName(g)}
                </button>
              ))}
          </div>
          {!profile.year && <p className={shared.help}>{t.yearStart.keepHint(t.gradeName(now))}</p>}
        </section>
        <SchoolTypeField child={next} value={offered} onChange={(x) => setSchool(x ?? null)} />
        <section>
          <h3>{t.yearStart.subjects}</h3>
          {chips(choices.filter((c) => 'subject' in c))}
          <details>
            <summary>{t.yearStart.moreSubjects}</summary>
            {chips(choices.filter((c) => 'key' in c))}
          </details>
          <p className={shared.help}>{t.yearStart.subjectsHint}</p>
        </section>
        {open.length > 0 && (
          <section>
            <h3>{t.yearStart.goals}</h3>
            <ul>
              {open.map((g) => (
                <li key={g.id}>{g.title}</li>
              ))}
            </ul>
          </section>
        )}
        {!hasRoutine && (
          <label className={shared.field}>
            {t.yearStart.routine}
            <select value={routineIn} onChange={(e) => setRoutineIn(e.target.value)}>
              <option value="">{t.yearStart.noRoutine}</option>
              {chosen.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <StageChanges toGrade={to} keep={keep} onKeep={setKeep} />
        <div className={shared.end}>
          <button
            type="button"
            className={shared.btn}
            onClick={() => void attempt(saveBackup([profile], profile.nickname))}
          >
            {t.yearStart.backup}
          </button>
          <button type="button" className={shared.primary} onClick={() => void attempt(start())}>
            {t.yearStart.confirm}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
