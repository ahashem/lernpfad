import { useApp } from '../../app/context.ts';
import { go } from '../../app/hooks.ts';
import { useProfiles } from '../../db/index.ts';
import type { PathGoal } from '../../db/schema.ts';
import type { ID } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { AdoptPath } from '../../ui/Files/AdoptPath.tsx';
import { ParentButton } from '../../ui/Header/Header.tsx';
import shared from '../../ui/shared.module.css';
import s from '../../ui/Share/Share.module.css';

/** For one child, under the same rule as every other edit. */
export function AcceptPack({ goal, path }: { goal: PathGoal; path: string }) {
  const { data, canEdit, switchTo } = useApp();
  const profiles = useProfiles() ?? [];
  const choose = (id: ID) => {
    switchTo(id);
    // Switching leads to the start page. The link stays open for the other child.
    go(path);
  };
  return (
    <>
      {profiles.length > 1 && (
        <label className={shared.field}>
          {t.pack.child}
          <select value={data.profile.id} onChange={(e) => choose(e.target.value)}>
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.emoji} {p.nickname}
              </option>
            ))}
          </select>
        </label>
      )}
      {canEdit ? (
        <AdoptPath path={goal} confirm={t.pack.confirm} onDone={() => go('/')} />
      ) : (
        <div className={s.gate} data-on-header>
          <ParentButton dot={false} />
          <p>{t.pack.askParent}</p>
        </div>
      )}
    </>
  );
}
