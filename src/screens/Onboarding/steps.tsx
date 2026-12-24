import { SCALES } from '../../config/scales.ts';
import { GRADES, stageForGrade, STAGES } from '../../config/stages.ts';
import { SUGGESTIONS } from '../../config/subjects.ts';
import type { GoalType } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { SchoolTypeField } from '../../ui/SchoolYear/SchoolTypeField.tsx';
import shared from '../../ui/shared.module.css';
import { chosenSubjects, gradeValues, type Draft } from './draft.ts';
import { EmojiPicker } from './EmojiPicker.tsx';
import s from './Onboarding.module.css';

const TYPES = Object.keys(t.goalType) as GoalType[];

interface Props {
  draft: Draft;
  set: (patch: Partial<Draft>) => void;
}

export function ChildStep({ draft, set }: Props) {
  const { nickname, emoji, grade, stage } = draft;
  return (
    <>
      <h2>{t.start.who}</h2>
      <label className={shared.field}>
        {t.start.nickname}
        <input
          value={nickname}
          maxLength={24}
          autoComplete="off"
          onChange={(e) => set({ nickname: e.target.value })}
          autoFocus
        />
        <span className={shared.help}>{t.start.nicknameHint}</span>
      </label>
      <label className={shared.field}>
        {t.start.gradeField}
        <select
          value={grade}
          onChange={(e) => {
            const to = Number(e.target.value);
            // Within a stage, answers that were already changed stay.
            set(stageForGrade(to) === stage ? { grade: to } : gradeValues(to));
          }}
        >
          {GRADES.map((g) => (
            <option key={g} value={g}>
              {t.gradeName(g)}
            </option>
          ))}
        </select>
      </label>
      <EmojiPicker value={emoji} onChange={(x) => set({ emoji: x })} />
    </>
  );
}

export function SchoolStep({ draft, set }: Props) {
  return (
    <>
      <h2>{t.start.school}</h2>
      <label className={shared.field}>
        {t.start.region}
        <select value={draft.region} onChange={(e) => set({ region: e.target.value })}>
          <option value="">{t.common.none}</option>
          {Object.entries(t.region).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <span className={shared.help}>{t.start.regionHint}</span>
      </label>
      <SchoolTypeField
        child={draft}
        value={draft.schoolType}
        onChange={(schoolType) => set({ schoolType })}
      />
      <label className={shared.field}>
        {t.start.scale}
        <select value={draft.scaleId} onChange={(e) => set({ scaleId: e.target.value })}>
          {SCALES.map((x) => (
            <option key={x.id} value={x.id}>
              {t.scale[x.id]}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}

const toggled = <T,>(list: readonly T[], x: T): T[] =>
  list.includes(x) ? list.filter((y) => y !== x) : [...list, x];

export function SubjectsStep({ draft: { stage, keys, custom, own }, set }: Props) {
  const addOwn = () => {
    const name = own.trim();
    set({ own: '', custom: name && !custom.includes(name) ? [...custom, name] : custom });
  };
  return (
    <>
      <h2>{t.start.subjects}</h2>
      <p>{t.start.subjectsHint}</p>
      <div className={shared.row}>
        {SUGGESTIONS[stage].all.map((k) => (
          <button
            key={k}
            type="button"
            className={shared.chip}
            aria-pressed={keys.includes(k)}
            onClick={() => set({ keys: toggled(keys, k) })}
          >
            {t.subject[k][0]}
          </button>
        ))}
        {custom.map((name) => (
          <button
            key={name}
            type="button"
            className={shared.chip}
            aria-pressed
            onClick={() => set({ custom: toggled(custom, name) })}
          >
            {name}
          </button>
        ))}
      </div>
      <div className={s.own}>
        <label className={shared.field}>
          {t.start.custom}
          <input
            value={own}
            maxLength={40}
            onChange={(e) => set({ own: e.target.value })}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              addOwn();
            }}
          />
        </label>
        <button type="button" className={shared.btn} onClick={addOwn}>
          {t.start.customAdd}
        </button>
      </div>
    </>
  );
}

export function GoalStep({ draft, set }: Props) {
  const { firstGoal } = STAGES[draft.stage];
  return (
    <>
      <h2>{t.start.firstGoal}</h2>
      <div className={shared.row} role="radiogroup" aria-label={t.editor.type}>
        {[firstGoal, ...TYPES.filter((x) => x !== firstGoal)].map((x) => (
          <button
            key={x}
            type="button"
            role="radio"
            aria-checked={draft.type === x}
            className={shared.chip}
            onClick={() => set({ type: x })}
          >
            {x === 'exam' ? t.stage[draft.stage].exam : t.goalType[x]}
          </button>
        ))}
      </div>
      <label className={shared.field}>
        {t.editor.subject}
        <select value={draft.subject} onChange={(e) => set({ subject: e.target.value })}>
          {chosenSubjects(draft).map((x) => (
            <option key={x.name} value={x.name}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
      {draft.type !== 'routine' && (
        <label className={shared.field}>
          {t.editor.date}
          <input type="date" value={draft.date} onChange={(e) => set({ date: e.target.value })} />
        </label>
      )}
    </>
  );
}
