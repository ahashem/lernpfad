import IconLock from '@tabler/icons-react/icons/IconLock';
import IconLockOpen from '@tabler/icons-react/icons/IconLockOpen';
import IconMedal from '@tabler/icons-react/icons/IconMedal';
import IconSettings from '@tabler/icons-react/icons/IconSettings';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { go } from '../../app/hooks.ts';
import { useApp } from '../../app/context.ts';
import { toast } from '../../app/feedback.ts';
import { backupDue } from '../../domain/backupDue.ts';
import { cupIndex, safeStepsBySubject } from '../../domain/badges.ts';
import { daysThisWeek } from '../../domain/routine.ts';
import { levelInfo, XP_PER_LEVEL, xpOf } from '../../domain/xp.ts';
import { t } from '../../i18n/index.ts';
import { needsInstall } from '../Install/InstallCard.tsx';
import s from './Header.module.css';

const HOLD_MS = 1500;

function ParentButton({ dot }: { dot: boolean }) {
  const { parent, setParent } = useApp();
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    opened = useRef(false);
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };
  const start = () => {
    if (parent || timer.current) return;
    setHolding(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      opened.current = true;
      setHolding(false);
      setParent(true);
    }, HOLD_MS);
  };
  useEffect(() => stop, []);
  const release = () => {
    stop();
    if (opened.current) {
      opened.current = false;
      return;
    }
    if (parent) setParent(false);
    else toast(t.header.hold);
  };
  return (
    <button
      type="button"
      className={`${s.btn} ${s.parent}`}
      data-holding={holding || undefined}
      aria-pressed={parent}
      aria-label={
        parent
          ? t.header.parentsEnd
          : dot
            ? `${t.header.parents}. ${t.header.hold} ${t.header.backupDue}`
            : `${t.header.parents}. ${t.header.hold}`
      }
      onPointerDown={(e) => {
        if (e.button === 0) {
          e.currentTarget.setPointerCapture(e.pointerId);
          start();
        }
      }}
      onPointerUp={release}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          release();
        }
      }}
      onClick={(e) => {
        if (e.detail === 0) setParent(!parent); // assistive technology cannot hold a button
      }}
      onBlur={stop}
    >
      <span className={s.fill} aria-hidden="true" />
      {parent ? <IconLockOpen size={22} aria-hidden /> : <IconLock size={22} aria-hidden />}
      <span className={s.label}>{t.header.parents}</span>
      {dot && <span className={s.dot} aria-hidden="true" />}
    </button>
  );
}

export function Header({
  onWeekGoal,
  onBadges,
  onSwitch,
  hint,
  onHintDone,
}: {
  onWeekGoal: () => void;
  onBadges: () => void;
  onSwitch: () => void;
  hint: boolean;
  onHintDone: () => void;
}) {
  const { data, progress, ctx, canEdit, neutral } = useApp();
  const { profile } = data;
  const xp = xpOf(data),
    info = levelInfo(xp),
    days = daysThisWeek(data.learnDays, ctx.today);
  const cups = [...safeStepsBySubject(data, progress).values()].reduce(
    (a, n) => a + cupIndex(n),
    0,
  );
  const due = backupDue(data, ctx.today, needsInstall());
  return (
    <header className={s.header} data-on-header>
      <div className={s.level}>
        <span className={s.ring} role="img" aria-label={t.header.level(info.level)}>
          {info.level}
        </span>
        <div>
          <strong>{t.rank[info.rank]}</strong>
          <small>{t.header.xp(xp, info.toNext, info.level + 1)}</small>
          <span className={s.xp} aria-hidden="true">
            <span style={{ '--part': info.into / XP_PER_LEVEL } as CSSProperties} />
          </span>
        </div>
      </div>
      <button
        type="button"
        className={s.btn}
        onClick={onWeekGoal}
        aria-label={t.header.days(days, profile.weekGoal)}
      >
        <span className={s.dots}>
          {Array.from({ length: Math.max(profile.weekGoal, days) }, (_, i) => (
            <i key={i} data-on={i < days || undefined} />
          ))}
        </span>
        <span className={s.label}>{t.header.daysShort}</span>
      </button>
      <button
        type="button"
        className={s.btn}
        onClick={onBadges}
        aria-label={t.header.badgesLabel(data.earned.length + cups)}
      >
        <IconMedal size={22} aria-hidden />
        <b>{data.earned.length + cups}</b> <span className={s.label}>{t.header.badges}</span>
      </button>
      <button
        type="button"
        className={s.btn}
        onClick={onSwitch}
        aria-label={t.header.profile(profile.nickname)}
      >
        <span className={s.emoji} aria-hidden="true">
          {profile.emoji}
        </span>
        <span className={`${s.label} ${s.name}`}>{profile.nickname}</span>
      </button>
      {canEdit && (
        <button
          type="button"
          className={s.btn}
          onClick={() => go('/settings')}
          aria-label={
            neutral && due ? `${t.header.settings}. ${t.header.backupDue}` : t.header.settings
          }
        >
          <IconSettings size={22} aria-hidden />
          <span className={s.label}>{t.header.settings}</span>
          {neutral && due && <span className={s.dot} aria-hidden="true" />}
        </button>
      )}
      {!neutral && <ParentButton dot={due} />}
      {hint && (
        <p className={s.hint} role="note">
          {neutral ? t.header.editHint : t.header.parentHint}{' '}
          <button type="button" onClick={onHintDone}>
            {t.header.gotIt}
          </button>
        </p>
      )}
    </header>
  );
}
