import { RestoreDialog } from '../../ui/Files/RestoreDialog.tsx';
import IconArchive from '@tabler/icons-react/icons/IconArchive';
import IconPlus from '@tabler/icons-react/icons/IconPlus';
import { useState } from 'react';
import { attempt } from '../../app/feedback.ts';
import { shareOn } from '../../config/flags.ts';
import { SHELF_PATH } from '../../config/paths.ts';
import { SUGGESTIONS } from '../../config/subjects.ts';
import { createProfile } from '../../db/profiles.ts';
import { schoolTypes } from '../../domain/schoolType.ts';
import type { ID } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { InstallCard, needsInstall } from '../../ui/Install/InstallCard.tsx';
import shared from '../../ui/shared.module.css';
import { chosenSubjects, startDraft, type Draft } from './draft.ts';
import { Intro } from './Intro.tsx';
import s from './Onboarding.module.css';
import { ChildStep, GoalStep, SchoolStep, SubjectsStep } from './steps.tsx';

const STEPS = [ChildStep, SchoolStep, SubjectsStep, GoalStep];

function problemOf(step: number, draft: Draft): string {
  if (step === 1 && !draft.nickname.trim()) return t.start.needName;
  if (step === 3 && !chosenSubjects(draft).length) return t.start.needSubject;
  return '';
}

export function save(draft: Draft, withGoal: boolean): Promise<ID> {
  const { nickname, emoji, grade, scaleId, type, date, stage, intro } = draft,
    subjects = chosenSubjects(draft);
  return createProfile({
    nickname,
    emoji,
    grade,
    scaleId,
    intro,
    region: draft.region || null,
    // A later change of grade or state can leave an answer that is no longer offered.
    schoolType: schoolTypes({ grade, region: draft.region }).find((x) => x === draft.schoolType),
    subjects: subjects.map((x) => x.source),
    core: SUGGESTIONS[stage].core,
    goal: withGoal
      ? {
          type,
          subject: Math.max(
            0,
            subjects.findIndex((x) => x.name === draft.subject),
          ),
          date: type === 'routine' ? null : date || null,
        }
      : null,
  });
}

function NewChild({ onCreated, onLeave }: { onCreated: (id: ID) => void; onLeave: () => void }) {
  const [draft, setDraft] = useState(startDraft),
    [step, setStep] = useState(1),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const Step = STEPS[step - 1]!,
    last = step === STEPS.length;

  const finish = async (withGoal: boolean) => {
    setBusy(true);
    try {
      onCreated(await save(draft, withGoal));
    } finally {
      setBusy(false);
    }
  };
  const next = () => {
    const problem = problemOf(step, draft);
    setError(problem);
    if (problem) return;
    if (last) void attempt(finish(true));
    else setStep(step + 1);
  };
  const back = () => {
    setError('');
    if (step === 1) onLeave();
    else setStep(step - 1);
  };
  return (
    <form
      className={`${shared.panel} ${shared.stack}`}
      onSubmit={(e) => {
        e.preventDefault();
        next();
      }}
    >
      <p className={shared.help}>{t.start.step(step, STEPS.length)}</p>
      <Step draft={draft} set={(patch) => setDraft((d) => ({ ...d, ...patch }))} />
      {error && (
        <p className={shared.error} role="alert">
          {error}
        </p>
      )}
      <div className={shared.end}>
        <button type="button" className={shared.btn} onClick={back}>
          {t.common.back}
        </button>
        {last && (
          <button
            type="button"
            className={shared.btn}
            disabled={busy}
            onClick={() => void attempt(finish(false))}
          >
            {t.common.later}
          </button>
        )}
        <button type="submit" className={shared.primary} disabled={busy}>
          {last ? t.start.finish : t.common.next}
        </button>
      </div>
    </form>
  );
}

function Choices({
  startLabel,
  onNew,
  onRestore,
  onCancel,
}: {
  startLabel: string;
  onNew: () => void;
  onRestore: () => void;
  onCancel: (() => void) | undefined;
}) {
  return (
    <>
      {needsInstall() && (
        <p>
          <b>{t.start.installFirst}</b>
        </p>
      )}
      <div className={s.choices}>
        <button type="button" className={shared.primary} onClick={onNew}>
          <IconPlus size={24} aria-hidden />
          {startLabel}
        </button>
        <button type="button" className={shared.btn} onClick={onRestore}>
          <IconArchive size={24} aria-hidden />
          {t.start.haveBackup}
        </button>
        {/* Only before the first child: with one, the page is reached from "Meine Ziele". */}
        {shareOn() && !onCancel && (
          <a className={shared.ghost} href={`#${SHELF_PATH}`}>
            {t.shelf.fromStart}
          </a>
        )}
        {onCancel && (
          <button type="button" className={shared.ghost} onClick={onCancel}>
            {t.common.cancel}
          </button>
        )}
      </div>
      <InstallCard />
    </>
  );
}

export function Onboarding({
  onCreated,
  onRestored,
  onCancel,
}: {
  onCreated: (id: ID) => void;
  onRestored: (id: ID) => void;
  onCancel?: () => void;
}) {
  const [adding, setAdding] = useState(false),
    [restoring, setRestoring] = useState(false);
  // Only a family that already has a child here can cancel.
  const known = onCancel !== undefined;
  const choices = (
    <Choices
      startLabel={known ? t.start.newChild : t.intro.start}
      onNew={() => setAdding(true)}
      onRestore={() => setRestoring(true)}
      onCancel={onCancel}
    />
  );
  return (
    <>
      {known || adding ? (
        <main className={s.page}>
          <h1>{t.start.title}</h1>
          {adding ? (
            <NewChild onCreated={onCreated} onLeave={() => setAdding(false)} />
          ) : (
            <>
              <p>{t.start.intro}</p>
              {choices}
            </>
          )}
        </main>
      ) : (
        <Intro>{choices}</Intro>
      )}
      {restoring && (
        <RestoreDialog
          onClose={() => setRestoring(false)}
          onDone={(ids) => {
            setRestoring(false);
            if (ids[0]) onRestored(ids[0]);
          }}
        />
      )}
    </>
  );
}
