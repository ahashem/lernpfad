import { useApp } from '../../app/context.ts';
import { go } from '../../app/hooks.ts';
import { useProfiles } from '../../db/index.ts';
import { singleGoal } from '../../db/pack.ts';
import type { Pack } from '../../db/packSchema.ts';
import type { ID } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { AdoptPath } from '../../ui/Files/AdoptPath.tsx';
import { AdoptPack } from '../../ui/Share/AdoptPack.tsx';
import { ParentButton } from '../../ui/Header/Header.tsx';
import shared from '../../ui/shared.module.css';
import s from '../../ui/Share/Share.module.css';

/** For one child, under the same rule as every other edit. */
export function AcceptPack({ pack, path }: { pack: Pack; path: string }) {
  const { data, canEdit, switchTo } = useApp();
  const profiles = useProfiles() ?? [];
  const choose = (id: ID) => {
    switchTo(id);
    // Switching leads to the start page. The link stays open for the other child.
    go(path);
  };
  const goal = singleGoal(pack);
  const done = () => go('/');
  const form = goal ? (
    <AdoptPath path={goal} confirm={t.pack.confirm} onDone={done} />
  ) : (
    <AdoptPack pack={pack} onDone={done} />
  );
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
        form
      ) : (
        <div className={s.gate} data-on-header>
          <ParentButton dot={false} />
          <p>{t.pack.askParent}</p>
        </div>
      )}
    </>
  );
}
