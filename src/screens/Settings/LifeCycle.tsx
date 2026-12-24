import { useState } from 'react';
import { useApp, useWords } from '../../app/context.ts';
import { attempt, toast } from '../../app/feedback.ts';
import { deleteProfile } from '../../db/profiles.ts';
import { undoYear } from '../../db/schoolYear.ts';
import { nextYear } from '../../domain/schoolYear.ts';
import { t } from '../../i18n/index.ts';
import { StartYearDialog } from '../../ui/SchoolYear/StartYearDialog.tsx';
import shared from '../../ui/shared.module.css';

export function SchoolYear() {
  const { data, ctx } = useApp();
  const [open, setOpen] = useState(false);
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
      {schoolYear && (
        <div>
          <button type="button" className={shared.btn} onClick={() => setOpen(true)}>
            {t.yearStart.open(t.schoolYear.name(schoolYear))}
          </button>
        </div>
      )}
      {schoolYear && open && (
        <StartYearDialog schoolYear={schoolYear} onClose={() => setOpen(false)} />
      )}
    </>
  );
}

export function DeleteProfile() {
  const { data, switchTo } = useApp();
  const [typed, setTyped] = useState('');
  const words = useWords(t.settings);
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
        {words.deleteType(nickname)}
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
