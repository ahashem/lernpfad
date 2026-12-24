import { useState, useTransition } from 'react';
import { attempt } from '../../app/feedback.ts';
import { readBackup, restoreBackup, type RestoreChoice } from '../../db/backup.ts';
import { useProfiles } from '../../db/index.ts';
import { fromDay } from '../../domain/dates.ts';
import type { ID, ProfileData } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import shared from '../shared.module.css';
import { FilePick } from './FilePick.tsx';
import { ProfilePicture } from '../ProfilePicture/ProfilePicture.tsx';

const EXISTING: { choice: RestoreChoice; label: string }[] = [
  { choice: 'replace', label: t.restore.replace },
  { choice: 'copy', label: t.restore.copy },
  { choice: 'skip', label: t.restore.skip },
];

export function RestoreDialog({
  onClose,
  onDone,
}: {
  onClose: () => void;
  onDone: (ids: ID[]) => void;
}) {
  const known = new Set((useProfiles() ?? []).map((p) => p.id));
  const [list, setList] = useState<ProfileData[] | null>(null),
    [choices, setChoices] = useState<Record<ID, RestoreChoice>>({}),
    [error, setError] = useState(''),
    [saving, startSaving] = useTransition();
  const apply = async () => {
    if (list!.some((d) => known.has(d.profile.id) && !choices[d.profile.id])) {
      setError(t.restore.needPick);
      return;
    }
    onDone(await restoreBackup(list!, (id) => (known.has(id) ? choices[id]! : 'add')));
  };
  return (
    <Dialog title={t.restore.title} onClose={onClose}>
      <FilePick
        read={readBackup}
        onRead={(x) => {
          setList(x);
          setChoices({});
          setError('');
        }}
      />
      {list?.length === 0 && <p>{t.restore.none}</p>}
      <ul className={shared.stack}>
        {list?.map(({ profile, goals, learnDays }) => {
          const { grade } = profile;
          const last = learnDays
            .map((l) => l.day)
            .sort()
            .at(-1);
          return (
            <li key={profile.id} className={shared.panel}>
              <p>
                <b>
                  <ProfilePicture emoji={profile.emoji} /> {profile.nickname}
                </b>
                , {t.gradeName(grade)}, {t.restore.goals(goals.length)},{' '}
                {last ? t.restore.lastDay(t.common.dateShort(fromDay(last))) : t.restore.noDay}
              </p>
              {known.has(profile.id) && (
                <>
                  <p>{t.restore.exists}</p>
                  <div
                    className={shared.row}
                    role="radiogroup"
                    aria-label={`${t.restore.pick} ${profile.nickname}`}
                  >
                    {EXISTING.map(({ choice, label }) => (
                      <button
                        key={choice}
                        type="button"
                        role="radio"
                        aria-checked={choices[profile.id] === choice}
                        className={shared.chip}
                        onClick={() => setChoices({ ...choices, [profile.id]: choice })}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ul>
      {error && (
        <p className={shared.error} role="alert">
          {error}
        </p>
      )}
      {!!list?.length && (
        <div className={shared.end}>
          <button
            type="button"
            className={shared.primary}
            disabled={saving}
            onClick={() =>
              startSaving(async () => {
                await attempt(apply());
              })
            }
          >
            {t.restore.confirm}
          </button>
        </div>
      )}
    </Dialog>
  );
}
