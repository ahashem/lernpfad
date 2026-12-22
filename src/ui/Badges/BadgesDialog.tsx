import IconAward from '@tabler/icons-react/icons/IconAward';
import IconTrophy from '@tabler/icons-react/icons/IconTrophy';
import { useApp } from '../../app/context.ts';
import { BADGES, CUPS } from '../../config/badges.ts';
import { cupIndex, safeStepsBySubject } from '../../domain/badges.ts';
import { levelInfo, xpOf } from '../../domain/xp.ts';
import { t } from '../../i18n/index.ts';
import { CUP_COLORS } from '../Celebration/Celebration.tsx';
import { Dialog } from '../Dialog/Dialog.tsx';
import s from './BadgesDialog.module.css';

export function BadgesDialog({ onClose }: { onClose: () => void }) {
  const { data, progress } = useApp();
  const steps = safeStepsBySubject(data, progress),
    earned = new Set(data.earned.map((e) => e.badgeId)),
    level = levelInfo(xpOf(data));
  return (
    <Dialog title={t.badges.title} onClose={onClose}>
      <p>{t.badges.nextLevel(level.toNext, level.level + 1)}</p>
      <h3>{t.cup.title}</h3>
      <ul className={s.grid}>
        {data.subjects
          .filter((x) => !x.archived || steps.has(x.id))
          .map((x) => {
            const n = steps.get(x.id) ?? 0,
              i = cupIndex(n),
              next = CUPS[i];
            return (
              <li key={x.id} data-open={i === 0 || undefined}>
                <IconTrophy size={56} color={i ? CUP_COLORS[i - 1] : undefined} aria-hidden />
                <b>{x.name}</b>
                <span>{i ? t.cup.names[i - 1] : t.cup.none}</span>
                <small>{next ? t.cup.next(n, next.steps) : t.cup.all}</small>
              </li>
            );
          })}
      </ul>
      <h3>{t.badges.list}</h3>
      <ul className={s.grid}>
        {BADGES.map((id) => (
          <li key={id} data-open={!earned.has(id) || undefined}>
            <IconAward size={56} color="var(--c-success)" aria-hidden />
            <b>{t.badge[id][0]}</b>
            <small>{t.badge[id][1]}</small>
            <span className="sr-only">{earned.has(id) ? t.badges.earned : t.badges.open}</span>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
