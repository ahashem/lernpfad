import { useApp } from '../../app/context.ts';
import { stageValues, type StageValues } from '../../domain/newProfile.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';

const SHOW: { [K in keyof StageValues]: [string, (v: StageValues[K]) => string] } = {
  stage: [t.settings.stage, (v) => t.stage[v].name],
  scaleId: [t.start.scale, (v) => t.scale[v] ?? v],
  motto: [t.settings.motto, (v) => v],
  skin: [t.settings.skin, (v) => t.settings.skins[v]],
  weekGoal: [t.settings.weekGoal, String],
  tasksPerDay: [t.settings.tasksPerDay, String],
  editGate: [t.settings.gate, (v) => t.settings.gates[v]],
};

/** What the stage of the new grade would change. Nothing to see or choose if it stays the same. */
export function StageChanges({
  toGrade,
  keep,
  onKeep,
}: {
  toGrade: number;
  keep: boolean;
  onKeep: (keep: boolean) => void;
}) {
  const { profile } = useApp().data,
    next = stageValues(toGrade);
  const row = <K extends keyof StageValues>(key: K) => {
    const [label, show] = SHOW[key];
    return next[key] === profile[key]
      ? []
      : [<li key={key}>{t.yearStart.change(label, show(profile[key]), show(next[key]))}</li>];
  };
  const rows = (Object.keys(SHOW) as (keyof StageValues)[]).flatMap((key) => row(key));
  if (next.stage === profile.stage || !rows.length) return null;
  return (
    <section>
      <h3>{t.yearStart.settings}</h3>
      {!keep && <ul>{rows}</ul>}
      <label className={shared.check}>
        <input type="checkbox" checked={keep} onChange={(e) => onKeep(e.target.checked)} />
        {t.yearStart.keepSettings}
      </label>
    </section>
  );
}
