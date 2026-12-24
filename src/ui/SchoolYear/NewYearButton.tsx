import { useState } from 'react';
import { useApp } from '../../app/context.ts';
import { notice } from '../../app/feedback.ts';
import { schoolYearOf } from '../../domain/dates.ts';
import { yearOf } from '../../domain/schoolYear.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import { StartYearDialog } from './StartYearDialog.tsx';

/** Appears once a new school year has begun. A child with an edit gate needs a grown-up to go on. */
export function NewYearButton() {
  const { data, ctx, canEdit } = useApp();
  const [open, setOpen] = useState(false);
  const schoolYear = schoolYearOf(ctx.today);
  if (yearOf(data.profile) >= schoolYear) return null;
  return (
    <div>
      <button
        type="button"
        className={shared.primary}
        onClick={() => (canEdit ? setOpen(true) : notice(t.schoolYear.askAdult))}
      >
        {t.schoolYear.start}
      </button>
      {open && <StartYearDialog schoolYear={schoolYear} onClose={() => setOpen(false)} />}
    </div>
  );
}
