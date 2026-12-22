import { useState } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt, toast } from '../../app/feedback.ts';
import { MAX_GRADE } from '../../config/stages.ts';
import { deleteProfile } from '../../db/profiles.ts';
import { startYear, undoYear } from '../../db/schoolYear.ts';
import { stageValues, type StageValues } from '../../domain/newProfile.ts';
import { isOver } from '../../domain/progress.ts';
import { goalsToShelve, nextYear } from '../../domain/schoolYear.ts';
import { t } from '../../i18n/index.ts';
import shared from '../../ui/shared.module.css';

export function SchoolYear() {
  const { data, ctx } = useApp();
  const { profile } = data,
    schoolYear = nextYear(profile, ctx.today);
  const undo = async () => {
    if (await attempt(undoYear(profile.id))) toast(t.settings.yearUndone);
  };
  return (
    <>
      {profile.year?.before && (
        <>
          <p>{t.settings.yearUndoText}</p>
          <div>
            <button type="button" className={shared.btn} onClick={() => void attempt(undo())}>
              {t.settings.yearUndo}
            </button>
          </div>
        </>
      )}
      {schoolYear && <StartYear key={schoolYear} schoolYear={schoolYear} />}
    </>
  );
}

/** Shows what a new school year would change. Nothing happens until it is confirmed. */
function StartYear({ schoolYear }: { schoolYear: string }) {
  const { data, ctx } = useApp();
  const [open, setOpen] = useState(false),
    [useStage, setUseStage] = useState(true);
  const { profile } = data,
    { grade: now } = profile,
    grade = now + 1;
  if (grade > MAX_GRADE) return <p>{t.settings.yearNone}</p>;
  const shelved = goalsToShelve(data, []).filter((g) => !isOver(g, ctx.today)).length,
    next = stageValues(grade),
    c = t.settings.change;
  const show: { [K in keyof StageValues]: (v: StageValues[K]) => string } = {
    stage: (v) => t.stage[v].name,
    scaleId: (v) => t.scale[v] ?? v,
    motto: (v) => v,
    skin: (v) => t.settings.skins[v],
    weekGoal: String,
    tasksPerDay: String,
    editGate: (v) => t.settings.gates[v],
  };
  const row = <K extends keyof StageValues>(key: K, label: string) =>
    next[key] === profile[key] ? null : (
      <li key={key}>{c(label, show[key](profile[key]), show[key](next[key]))}</li>
    );
  const start = async () => {
    if (
      !(await attempt(
        startYear(profile.id, { schoolYear, grade, useStage, archive: [], revive: [], add: [] }),
      ))
    )
      return;
    setOpen(false);
    toast(t.settings.yearDone);
  };
  return (
    <>
      <p>{t.settings.yearText}</p>
      {!open ? (
        <button type="button" className={shared.btn} onClick={() => setOpen(true)}>
          {t.settings.yearStart}
        </button>
      ) : (
        <>
          <h3>{t.settings.yearPreview}</h3>
          <ul>
            <li>
              {t.gradeName(now)} → {t.gradeName(grade)}
            </li>
            <li>{t.settings.yearGoals(shelved)}</li>
            {useStage && [
              row('stage', t.settings.stage),
              row('scaleId', t.start.scale),
              row('motto', t.settings.motto),
              row('skin', t.settings.skin),
              row('weekGoal', t.settings.weekGoal),
              row('tasksPerDay', t.settings.tasksPerDay),
              row('editGate', t.settings.gate),
            ]}
          </ul>
          <label className={shared.check}>
            <input
              type="checkbox"
              checked={!useStage}
              onChange={(e) => setUseStage(!e.target.checked)}
            />
            {t.settings.yearKeep}
          </label>
          <div className={shared.row}>
            <button type="button" className={shared.btn} onClick={() => setOpen(false)}>
              {t.common.cancel}
            </button>
            <button type="button" className={shared.primary} onClick={() => void attempt(start())}>
              {t.settings.yearConfirm}
            </button>
          </div>
        </>
      )}
    </>
  );
}

export function DeleteProfile() {
  const { data, switchTo } = useApp();
  const [typed, setTyped] = useState('');
  const { nickname, id } = data.profile;
  const remove = async () => {
    await deleteProfile(id);
    switchTo(null);
  };
  return (
    <form
      className={shared.stack}
      onSubmit={(e) => {
        e.preventDefault();
        if (typed.trim() === nickname) void attempt(remove());
      }}
    >
      <p>{t.settings.deleteText(nickname)}</p>
      <label className={shared.field}>
        {t.settings.deleteType(nickname)}
        <input value={typed} autoComplete="off" onChange={(e) => setTyped(e.target.value)} />
      </label>
      <div>
        <button type="submit" className={shared.danger} disabled={typed.trim() !== nickname}>
          {t.settings.deleteProfile}
        </button>
      </div>
    </form>
  );
}
