import { useWords } from '../../app/context.ts';
import { schoolTypes } from '../../domain/schoolType.ts';
import type { Profile, SchoolType } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';

/** The optional question for the school type. Nothing is shown where there is nothing to choose. */
export function SchoolTypeField({
  child,
  value,
  onChange,
}: {
  child: Pick<Profile, 'grade' | 'region'>;
  value: SchoolType | undefined;
  onChange: (value: SchoolType | undefined) => void;
}) {
  const words = useWords(t.schoolType);
  const offered = schoolTypes(child);
  if (!offered.length) return null;
  return (
    <label className={shared.field}>
      {t.schoolType.label}
      <select
        value={offered.find((x) => x === value) ?? ''}
        onChange={(e) => onChange(offered.find((x) => x === e.target.value))}
      >
        <option value="">{t.schoolType.unanswered}</option>
        {offered.map((x) => (
          <option key={x} value={x}>
            {t.schoolType.names[x]}
          </option>
        ))}
      </select>
      <span className={shared.help}>{words.hint}</span>
    </label>
  );
}
