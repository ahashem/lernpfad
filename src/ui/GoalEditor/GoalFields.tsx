import { useState } from 'react';
import { useApp } from '../../app/context.ts';
import { shareOn } from '../../config/flags.ts';
import { scaleById } from '../../config/scales.ts';
import { defaultTitle } from '../../db/goals.ts';
import { LIMITS } from '../../db/schema.ts';
import { isTest } from '../../domain/progress.ts';
import type { Goal, GoalType, Repeat } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import { WeekdayFields } from './WeekdayFields.tsx';

const TYPES = Object.keys(t.goalType) as GoalType[],
  REPEATS = Object.keys(t.repeat) as Repeat[];

interface Props {
  draft: Goal;
  set: (patch: Partial<Goal>) => void;
}

export function GoalFields({ draft, set }: Props) {
  const { data, stage, subject } = useApp();
  const subjects = data.subjects.filter((x) => !x.archived || x.id === draft.subjectId),
    subjectName = subject(draft.subjectId)?.name ?? '';
  return (
    <div className={shared.grid}>
      <label className={shared.field}>
        {t.editor.subject}
        <select value={draft.subjectId ?? ''} onChange={(e) => set({ subjectId: e.target.value })}>
          {!draft.subjectId && <option value="">{t.plan.noSubject}</option>}
          {subjects.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
      <label className={shared.field}>
        {t.editor.type}
        <select
          value={draft.type}
          onChange={(e) => {
            const type = e.target.value as GoalType;
            set({ type, repeat: type === 'routine' ? 'daily' : 'once' });
          }}
        >
          {TYPES.map((x) => (
            <option key={x} value={x}>
              {x === 'exam' ? stage.examWord : t.goalType[x]}
            </option>
          ))}
        </select>
      </label>
      {draft.type === 'routine' ? (
        <>
          <label className={shared.field}>
            {t.editor.repeat}
            <select
              value={draft.repeat}
              onChange={(e) => set({ repeat: e.target.value as Repeat })}
            >
              {REPEATS.map((x) => (
                <option key={x} value={x}>
                  {t.repeat[x]}
                </option>
              ))}
            </select>
          </label>
          {draft.repeat === 'daily' && (
            <WeekdayFields days={draft.weekdays ?? []} onChange={(weekdays) => set({ weekdays })} />
          )}
          <label className={shared.field}>
            {t.editor.startsOn}
            <input
              type="date"
              value={draft.startsOn ?? ''}
              onChange={(e) => set({ startsOn: e.target.value })}
            />
          </label>
        </>
      ) : (
        <label className={shared.field}>
          {t.editor.date}
          <input
            type="date"
            value={draft.date ?? ''}
            onChange={(e) => set({ date: e.target.value || null })}
          />
        </label>
      )}
      {shareOn() && isTest(draft) && !draft.date && (
        <label className={shared.field}>
          {t.expected.field}
          <input
            type="date"
            value={draft.expectedWeek ?? ''}
            onChange={(e) => {
              const day = e.target.value;
              set(day ? { expectedWeek: day, locked: true } : { expectedWeek: undefined });
            }}
          />
        </label>
      )}
      <label className={shared.field}>
        {t.editor.title}
        <input
          value={draft.title}
          maxLength={LIMITS.text}
          placeholder={defaultTitle(draft.type, subjectName, stage.examWord)}
          onChange={(e) => set({ title: e.target.value })}
        />
      </label>
    </div>
  );
}

export function MoreFields({ draft, set }: Props) {
  const { data, stage, neutral } = useApp();
  const scale = scaleById(data.profile.scaleId);
  // Decided once, so that the field does not vanish while somebody empties it.
  const [filled] = useState(!!draft.windowText);
  const hasWindow = draft.type !== 'routine' && (filled || !shareOn() || !isTest(draft));
  return (
    <details>
      <summary>{t.editor.details}</summary>
      <div className={shared.grid}>
        <label className={shared.field}>
          {t.editor.typeLabel}
          <input
            value={draft.typeLabel ?? ''}
            maxLength={40}
            placeholder={draft.type === 'exam' ? stage.examWord : t.goalType[draft.type]}
            onChange={(e) => set({ typeLabel: e.target.value })}
          />
        </label>
        {hasWindow && !draft.date && (
          <label className={shared.field}>
            {t.editor.window}
            <input
              value={draft.windowText ?? ''}
              maxLength={60}
              onChange={(e) => set({ windowText: e.target.value })}
            />
          </label>
        )}
        <label className={shared.field}>
          {t.editor.target}
          {scale.values.length ? (
            <select value={draft.target} onChange={(e) => set({ target: e.target.value })}>
              {[...new Set(['', ...scale.values, draft.target])].map((v) => (
                <option key={v} value={v}>
                  {v || t.common.none}
                </option>
              ))}
            </select>
          ) : (
            <input
              value={draft.target}
              maxLength={100}
              onChange={(e) => set({ target: e.target.value })}
            />
          )}
        </label>
        <label className={shared.field}>
          {t.editor.source}
          <input
            value={draft.source}
            maxLength={LIMITS.text}
            onChange={(e) => set({ source: e.target.value })}
          />
          <span className={shared.help}>
            {neutral ? t.editor.sourceHintNeutral : t.editor.sourceHint}
          </span>
        </label>
      </div>
      <label className={shared.check}>
        <input
          type="checkbox"
          checked={draft.provisional}
          onChange={(e) => set({ provisional: e.target.checked })}
        />
        {t.editor.provisional}
      </label>
      {draft.type !== 'routine' && (
        <label className={shared.check}>
          <input
            type="checkbox"
            checked={draft.locked}
            onChange={(e) => set({ locked: e.target.checked })}
          />
          {t.editor.locked}
        </label>
      )}
    </details>
  );
}
