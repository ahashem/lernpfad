import { useState } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt } from '../../app/feedback.ts';
import { SCALES } from '../../config/scales.ts';
import { GRADES, STAGE_IDS } from '../../config/stages.ts';
import { updateProfile } from '../../db/profiles.ts';
import { correctGrade } from '../../domain/newProfile.ts';
import { WEEK_GOALS, type DayLoad, type StageOverrides } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import shared from '../../ui/shared.module.css';
import { SchoolTypeField } from '../../ui/SchoolYear/SchoolTypeField.tsx';
import { EmojiPicker } from '../Onboarding/EmojiPicker.tsx';
import s from './Settings.module.css';

function Pick<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (v: T) => void;
}) {
  return (
    <label className={shared.field}>
      {label}
      <select
        value={String(value)}
        onChange={(e) => onChange(options.find(([v]) => String(v) === e.target.value)![0])}
      >
        {options.map(([v, name]) => (
          <option key={v} value={String(v)}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
/** Saves when the field is left, so half-typed texts are not stored. */
function Text({
  label,
  value,
  max,
  onSave,
  type = 'text',
}: {
  label: string;
  value: string;
  max: number;
  onSave: (v: string) => void;
  type?: 'text' | 'number';
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <label className={shared.field}>
      {label}
      <input
        type={type}
        value={draft ?? value}
        maxLength={max}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          if (draft !== null && draft.trim() && draft !== value) onSave(draft.trim());
          setDraft(null);
        }}
      />
    </label>
  );
}
const numbers = <T extends number>(...list: T[]) => list.map((n) => [n, String(n)] as const);

export function ProfileSettings() {
  const { data, stage, setParent } = useApp();
  const { profile } = data;
  const save = (change: Parameters<typeof updateProfile>[1]) =>
    void attempt(updateProfile(profile.id, change));
  const override = (patch: StageOverrides) =>
    save((p) => ({ overrides: { ...p.overrides, ...patch } }));
  const minutes = (v: string) => Math.min(600, Math.max(1, Math.round(Number(v)) || 1));
  const week = profile.tasksByWeekday;
  return (
    <>
      <div className={shared.grid}>
        <Text
          label={t.start.nickname}
          value={profile.nickname}
          max={24}
          onSave={(nickname) => save({ nickname })}
        />
        <Text
          label={t.settings.motto}
          value={profile.motto}
          max={40}
          onSave={(motto) => save({ motto })}
        />
        <Pick
          label={t.start.gradeField}
          // eslint-disable-next-line no-restricted-syntax -- this field edits the grade
          value={profile.grade}
          options={GRADES.map((g) => [g, t.gradeName(g)] as const)}
          onChange={(grade) => {
            // A lower grade can bring back the lock for adults. Whoever corrects it stays in.
            setParent(true);
            save((p) => correctGrade(p, grade));
          }}
        />
        <SchoolTypeField
          child={profile}
          value={profile.schoolType}
          onChange={(schoolType) => save({ schoolType })}
        />
        <Pick
          label={t.settings.stage}
          value={profile.stage}
          options={STAGE_IDS.map((id) => [id, t.stage[id].name] as const)}
          onChange={(id) => save({ stage: id })}
        />
        <Pick
          label={t.settings.skin}
          value={profile.skin}
          options={[
            ['wald', t.settings.skins.wald],
            ['heft', t.settings.skins.heft],
          ]}
          onChange={(skin) => save({ skin })}
        />
        <Pick
          label={t.start.scale}
          value={profile.scaleId}
          options={SCALES.map((x) => [x.id, t.scale[x.id] ?? x.id] as const)}
          onChange={(scaleId) => save({ scaleId })}
        />
        <Pick
          label={t.settings.gate}
          value={profile.editGate}
          options={[
            ['hold', t.settings.gates.hold],
            ['none', t.settings.gates.none],
          ]}
          onChange={(editGate) => save({ editGate })}
        />
      </div>
      <p className={shared.help}>
        {t.settings.stageHint} {t.settings.gateNote}
      </p>
      <EmojiPicker value={profile.emoji} onChange={(emoji) => save({ emoji })} />

      <h3>{t.settings.reading}</h3>
      <div className={shared.grid}>
        <Pick
          label={t.settings.textSize}
          value={stage.bodyPx}
          options={[
            [16, t.settings.sizes[16]],
            [18, t.settings.sizes[18]],
            [20, t.settings.sizes[20]],
          ]}
          onChange={(bodyPx) => override({ bodyPx })}
        />
        <Pick
          label={t.settings.headerLine}
          value={stage.header}
          options={[
            ['art', t.settings.headers.art],
            ['compact', t.settings.headers.compact],
          ]}
          onChange={(header) => override({ header })}
        />
        <Pick
          label={t.settings.party}
          value={stage.celebration}
          options={[
            ['full', t.settings.parties.full],
            ['reduced', t.settings.parties.reduced],
            ['toast', t.settings.parties.toast],
          ]}
          onChange={(celebration) => override({ celebration })}
        />
      </div>
      <div className={shared.grid}>
        <label className={shared.check}>
          <input
            type="checkbox"
            checked={stage.readAloud}
            onChange={(e) => override({ readAloud: e.target.checked })}
          />
          {t.settings.readAloud}
        </label>
        <label className={shared.check}>
          <input
            type="checkbox"
            checked={stage.wideText}
            onChange={(e) => override({ wideText: e.target.checked })}
          />
          {t.settings.wideText}
        </label>
        <label className={shared.check}>
          <input
            type="checkbox"
            checked={stage.calm}
            onChange={(e) => override({ calm: e.target.checked })}
          />
          {t.settings.calm}
        </label>
      </div>

      <h3>{t.settings.learning}</h3>
      <div className={shared.grid}>
        <Pick
          label={t.settings.weekGoal}
          value={profile.weekGoal}
          options={numbers(...WEEK_GOALS)}
          onChange={(weekGoal) => save({ weekGoal })}
        />
        <Pick
          label={t.settings.tasksPerDay}
          value={profile.tasksPerDay}
          options={numbers(1, 2, 3)}
          onChange={(tasksPerDay) => save({ tasksPerDay })}
        />
        <Text
          label={t.settings.taskMinutes}
          type="number"
          value={String(stage.taskMinutes)}
          max={3}
          onSave={(v) => override({ taskMinutes: minutes(v) })}
        />
        <Text
          label={t.settings.mockMinutes}
          type="number"
          value={String(stage.mockMinutes)}
          max={3}
          onSave={(v) => override({ mockMinutes: minutes(v) })}
        />
        <Text
          label={t.settings.examWord}
          value={stage.examWord}
          max={40}
          onSave={(examWord) => override({ examWord })}
        />
      </div>
      <label className={shared.check}>
        <input
          type="checkbox"
          checked={!!week}
          onChange={(e) =>
            save({
              tasksByWeekday: e.target.checked
                ? Array<DayLoad>(7).fill(profile.tasksPerDay)
                : undefined,
            })
          }
        />
        {t.settings.byWeekday}
      </label>
      {week && (
        <div className={s.week}>
          {t.settings.weekdays.map((name, i) => (
            <Pick
              key={name}
              label={name}
              value={week[i] ?? profile.tasksPerDay}
              options={numbers<DayLoad>(0, 1, 2, 3)}
              onChange={(v) =>
                save((p) => ({
                  tasksByWeekday: (p.tasksByWeekday ?? week).map((x, k) => (k === i ? v : x)),
                }))
              }
            />
          ))}
        </div>
      )}
      {Object.keys(profile.overrides ?? {}).length > 0 && (
        <button
          type="button"
          className={shared.ghost}
          onClick={() => save({ overrides: undefined })}
        >
          {t.settings.applyStage(t.stage[profile.stage].name)}
        </button>
      )}
    </>
  );
}
