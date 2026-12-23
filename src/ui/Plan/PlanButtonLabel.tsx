import { useApp } from '../../app/context.ts';
import { isOver } from '../../domain/progress.ts';
import { isOwnEntry } from '../../domain/today.ts';
import { t } from '../../i18n/index.ts';

/** The button also leads to taking entries out, and says so as soon as there is one. */
export function PlanButtonLabel() {
  const { data, ctx } = useApp();
  const any = data.goals.some((g) => isOwnEntry(g) && !isOver(g, ctx.today));
  return any ? t.plan.change : t.plan.add;
}
