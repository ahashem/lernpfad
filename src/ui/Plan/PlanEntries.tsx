import { useState } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt } from '../../app/feedback.ts';
import { setGoalDone } from '../../db/goals.ts';
import { isOver } from '../../domain/progress.ts';
import { isOwnEntry } from '../../domain/today.ts';
import type { ID } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import s from './PlanDialog.module.css';

/** What the plan already holds. Taking one out closes it, so its ticks and XP stay. */
export function PlanEntries() {
  const { data, ctx } = useApp();
  // Stays listed until the dialog closes, so that a wrong tap can be taken back.
  const [removed, setRemoved] = useState<ID[]>([]);
  const entries = data.goals.filter(
    (g) => isOwnEntry(g) && (removed.includes(g.id) || !isOver(g, ctx.today)),
  );
  if (!entries.length) return null;
  const set = (id: ID, out: boolean) =>
    setGoalDone(id, out).then(() =>
      setRemoved((ids) => (out ? [...ids, id] : ids.filter((x) => x !== id))),
    );
  return (
    <section>
      <h3 className={shared.help}>{t.plan.mine}</h3>
      <ul className={s.entries}>
        {entries.map((g) => {
          const out = removed.includes(g.id),
            action = out ? t.plan.restore : t.plan.remove;
          return (
            <li key={g.id}>
              <span>
                <b>{g.title}</b>
                <small className={shared.help}>
                  {out
                    ? t.plan.removed
                    : g.weekdays!.map((i) => t.common.weekdaysShort[i]).join(', ')}
                </small>
              </span>
              <button
                type="button"
                className={shared.btn}
                aria-label={`${g.title}: ${action}`}
                onClick={() => void attempt(set(g.id, !out))}
              >
                {action}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
