import IconArchive from '@tabler/icons-react/icons/IconArchive';
import IconPlus from '@tabler/icons-react/icons/IconPlus';
import { lazy, Suspense, useState } from 'react';
import { MAX_GRADE, MIN_GRADE, STAGES, stageForGrade } from '../../config/stages.ts';
import { SCALES } from '../../config/scales.ts';
import { SUGGESTIONS, type SubjectKey } from '../../config/subjects.ts';
import { createProfile } from '../../db/actions.ts';
import type { GoalType, ID } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { InstallCard, needsInstall } from '../../ui/Install/InstallCard.tsx';
import shared from '../../ui/shared.module.css';
import { EmojiPicker } from './EmojiPicker.tsx';
import s from './Onboarding.module.css';

const RestoreDialog = lazy(() => import('../../ui/Files/RestoreDialog.tsx'));
const STEPS = 4;
const TYPES = Object.keys(t.goalType) as GoalType[],
  GRADES = Array.from({ length: MAX_GRADE - MIN_GRADE + 1 }, (_, i) => MIN_GRADE + i);

export function Onboarding({
  onCreated,
  onRestored,
  onCancel,
}: {
  onCreated: (id: ID) => void;
  onRestored: (id: ID) => void;
  onCancel?: () => void;
}) {
  const [step, setStep] = useState(0),
    [restore, setRestore] = useState(false),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const [nickname, setNickname] = useState(''),
    [emoji, setEmoji] = useState('🦊'),
    [grade, setGradeValue] = useState(5);
  const [region, setRegion] = useState(''),
    [scaleId, setScale] = useState(STAGES[stageForGrade(5)].scaleId);
  const [keys, setKeys] = useState<SubjectKey[]>(SUGGESTIONS[stageForGrade(5)].core),
    [custom, setCustom] = useState<string[]>([]),
    [own, setOwn] = useState('');
  const [type, setType] = useState<GoalType>(STAGES[stageForGrade(5)].firstGoal),
    [subject, setSubject] = useState(0),
    [date, setDate] = useState('');
  const stage = stageForGrade(grade),
    suggestions = SUGGESTIONS[stage];
  // A new grade brings the suggestions of its stage.
  const setGrade = (g: number) => {
    const next = stageForGrade(g);
    setGradeValue(g);
    if (next === stage) return;
    setScale(STAGES[next].scaleId);
    setKeys(SUGGESTIONS[next].core);
    setType(STAGES[next].firstGoal);
  };
  const subjects = [
    ...suggestions.all
      .filter((k) => keys.includes(k))
      .map((k) => ({ source: k as SubjectKey | { name: string }, name: t.subject[k][0] })),
    ...custom.map((name) => ({ source: { name }, name })),
  ];

  const next = () => {
    const problem =
      step === 1 && !nickname.trim()
        ? t.start.needName
        : step === 3 && !subjects.length
          ? t.start.needSubject
          : '';
    setError(problem);
    if (!problem) setStep(step + 1);
  };
  const finish = async (withGoal: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      onCreated(
        await createProfile({
          nickname,
          emoji,
          grade,
          region: region || null,
          scaleId,
          subjects: subjects.map((x) => x.source),
          core: suggestions.core,
          goal: withGoal
            ? {
                type,
                subject: Math.min(subject, subjects.length - 1),
                date: type === 'routine' ? null : date || null,
              }
            : null,
        }),
      );
    } catch {
      setError(t.app.error);
      setBusy(false);
    }
  };
  const addOwn = () => {
    const name = own.trim();
    if (name && !custom.includes(name)) setCustom([...custom, name]);
    setOwn('');
  };

  return (
    <main className={s.page}>
      <h1>{t.start.title}</h1>
      {step === 0 ? (
        <>
          <p>{t.start.intro}</p>
          {needsInstall() && (
            <p>
              <b>{t.start.installFirst}</b>
            </p>
          )}
          <div className={s.choices}>
            <button type="button" className={shared.primary} onClick={() => setStep(1)}>
              <IconPlus size={24} aria-hidden />
              {t.start.newChild}
            </button>
            <button type="button" className={shared.btn} onClick={() => setRestore(true)}>
              <IconArchive size={24} aria-hidden />
              {t.start.haveBackup}
            </button>
            {onCancel && (
              <button type="button" className={shared.ghost} onClick={onCancel}>
                {t.common.cancel}
              </button>
            )}
          </div>
          <InstallCard />
        </>
      ) : (
        <form
          className={`${shared.panel} ${shared.stack}`}
          onSubmit={(e) => {
            e.preventDefault();
            if (step < STEPS) next();
            else void finish(true);
          }}
        >
          <p className={shared.help}>{t.start.step(step, STEPS)}</p>
          {step === 1 && (
            <>
              <h2>{t.start.who}</h2>
              <label className={shared.field}>
                {t.start.nickname}
                <input
                  value={nickname}
                  maxLength={24}
                  autoComplete="off"
                  onChange={(e) => setNickname(e.target.value)}
                  autoFocus
                />
                <span className={shared.help}>{t.start.nicknameHint}</span>
              </label>
              <label className={shared.field}>
                {t.start.grade}
                <select value={grade} onChange={(e) => setGrade(Number(e.target.value))}>
                  {GRADES.map((g) => (
                    <option key={g} value={g}>
                      {t.grade(g)}
                    </option>
                  ))}
                </select>
              </label>
              <EmojiPicker value={emoji} onChange={setEmoji} />
            </>
          )}
          {step === 2 && (
            <>
              <h2>{t.start.school}</h2>
              <label className={shared.field}>
                {t.start.region}
                <select value={region} onChange={(e) => setRegion(e.target.value)}>
                  <option value="">{t.common.none}</option>
                  {Object.entries(t.region).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
                <span className={shared.help}>{t.start.regionHint}</span>
              </label>
              <label className={shared.field}>
                {t.start.scale}
                <select value={scaleId} onChange={(e) => setScale(e.target.value)}>
                  {SCALES.map((x) => (
                    <option key={x.id} value={x.id}>
                      {t.scale[x.id]}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          {step === 3 && (
            <>
              <h2>{t.start.subjects}</h2>
              <p>{t.start.subjectsHint}</p>
              <div className={shared.row}>
                {suggestions.all.map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={shared.chip}
                    aria-pressed={keys.includes(k)}
                    onClick={() =>
                      setKeys(keys.includes(k) ? keys.filter((x) => x !== k) : [...keys, k])
                    }
                  >
                    {t.subject[k][0]}
                  </button>
                ))}
                {custom.map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={shared.chip}
                    aria-pressed
                    onClick={() => setCustom(custom.filter((x) => x !== n))}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <div className={s.own}>
                <label className={shared.field}>
                  {t.start.custom}
                  <input
                    value={own}
                    maxLength={40}
                    onChange={(e) => setOwn(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addOwn();
                      }
                    }}
                  />
                </label>
                <button type="button" className={shared.btn} onClick={addOwn}>
                  {t.start.customAdd}
                </button>
              </div>
            </>
          )}
          {step === 4 && (
            <>
              <h2>{t.start.firstGoal}</h2>
              <div className={shared.row} role="radiogroup" aria-label={t.editor.type}>
                {[
                  STAGES[stage].firstGoal,
                  ...TYPES.filter((x) => x !== STAGES[stage].firstGoal),
                ].map((x) => (
                  <button
                    key={x}
                    type="button"
                    role="radio"
                    aria-checked={type === x}
                    className={shared.chip}
                    onClick={() => setType(x)}
                  >
                    {x === 'exam' ? t.stage[stage].exam : t.goalType[x]}
                  </button>
                ))}
              </div>
              <label className={shared.field}>
                {t.editor.subject}
                <select value={subject} onChange={(e) => setSubject(Number(e.target.value))}>
                  {subjects.map((x, i) => (
                    <option key={x.name} value={i}>
                      {x.name}
                    </option>
                  ))}
                </select>
              </label>
              {type !== 'routine' && (
                <label className={shared.field}>
                  {t.editor.date}
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                </label>
              )}
            </>
          )}
          {error && (
            <p className={shared.error} role="alert">
              {error}
            </p>
          )}
          <div className={shared.end}>
            <button
              type="button"
              className={shared.btn}
              onClick={() => {
                setError('');
                setStep(step - 1);
              }}
            >
              {t.common.back}
            </button>
            {step === STEPS && (
              <button
                type="button"
                className={shared.btn}
                disabled={busy}
                onClick={() => void finish(false)}
              >
                {t.common.later}
              </button>
            )}
            <button type="submit" className={shared.primary} disabled={busy}>
              {step === STEPS ? t.start.finish : t.common.next}
            </button>
          </div>
        </form>
      )}
      {restore && (
        <Suspense fallback={null}>
          <RestoreDialog
            onClose={() => setRestore(false)}
            onDone={(ids) => {
              setRestore(false);
              if (ids[0]) onRestored(ids[0]);
            }}
          />
        </Suspense>
      )}
    </main>
  );
}
