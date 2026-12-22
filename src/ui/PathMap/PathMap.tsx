import IconCheck from '@tabler/icons-react/icons/IconCheck';
import IconLock from '@tabler/icons-react/icons/IconLock';
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { fromDay } from '../../domain/dates.ts';
import { layoutPath } from '../../domain/pathmap.ts';
import {
  activeSteps,
  complete,
  countStep,
  flatSteps,
  hasFaces,
  levelOf,
  type FlatStep,
  type Progress,
} from '../../domain/progress.ts';
import type { Day, Goal, ID, Level, SwatchId } from '../../domain/types.ts';
import { nextStepId, type StepAccess } from '../../domain/unlock.ts';
import { t } from '../../i18n/index.ts';
import { Face } from '../Face/Face.tsx';
import { subjectVar } from '../Icon/SubjectIcon.tsx';
import s from './PathMap.module.css';

interface StopProps {
  index: number;
  title: string;
  look: StepAccess;
  level: Level | null;
  next: boolean;
  selected: boolean;
  secret: boolean;
  mock: boolean;
  done: number;
  total: number;
  ticked: boolean;
  style?: CSSProperties;
  onSelect?: () => void;
  focusKey?: string;
}

function StopIcon({ look, level, ticked, secret, index }: StopProps) {
  if (secret) return '?';
  // A step that is 'notyet' may be opened, so it shows its number like any other.
  if (look === 'locked') return <IconLock size={26} aria-hidden />;
  if (level) return <Face level={level} size="100%" />;
  return ticked ? <IconCheck size={30} stroke={3} aria-hidden /> : index;
}
/** What a screen reader hears after the title. */
function stateText({ look, level, next, mock, done, total }: StopProps): string[] {
  const bits: string[] = [];
  if (level) bits.push(t.level[level]);
  if (look === 'open' && total) bits.push(t.map.done(done, total));
  if (next) bits.push(t.map.next);
  if (look !== 'open') bits.push(t.map[look]);
  if (mock) bits.push(t.stepKind.mock);
  return bits;
}

/** One stop. Also shown on the token page with every state. */
export function Stop(stop: StopProps) {
  const { index, look, next, selected, mock, done, total } = stop,
    label = stop.secret ? t.map.secret : stop.title;
  return (
    <button
      type="button"
      className={s.stop}
      style={stop.style}
      data-look={look}
      data-next={next || undefined}
      data-mock={mock || undefined}
      aria-current={selected ? 'step' : undefined}
      onClick={stop.onSelect}
      data-focus-key={stop.focusKey}
    >
      <span className={s.circle} aria-hidden="true">
        <StopIcon {...stop} />
        {look === 'open' && total > 0 && (
          <span className={s.pill} data-full={done === total || undefined}>
            {done}/{total}
          </span>
        )}
      </span>
      <span className="sr-only">{index}. </span>
      <span className={s.label}>{label}</span>
      <span className="sr-only">{stateText(stop).map((x) => `, ${x}`)}</span>
    </button>
  );
}

/** Signs at the first stop of a section: its title and, where it changes, its day. */
function signs(steps: readonly FlatStep[]): Map<ID, string> {
  const out = new Map<ID, string>();
  let lastDay: Day | undefined;
  for (const { section, step, firstInSection } of steps) {
    if (!firstInSection) continue;
    const title = activeSteps(section).length === 1 ? '' : section.title,
      day = section.day && section.day !== lastDay ? t.common.date(fromDay(section.day)) : '';
    lastDay = section.day ?? lastDay;
    const text = [title, day].filter(Boolean).join(' · ');
    if (text) out.set(step.id, text);
  }
  return out;
}

interface Props {
  goal: Goal;
  color: SwatchId | undefined;
  progress: Progress;
  access: Map<ID, StepAccess>;
  today: Day;
  selected: ID | null;
  rowH: number;
  onSelect: (stepId: ID) => void;
}

export function PathMap({ goal, color, progress, access, today, selected, rowH, onSelect }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current!;
    const measure = () => setWidth(Math.floor(el.clientWidth)); // same width, same state: no new drawing
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const steps = flatSteps(goal);
  const layout = layoutPath(width || 800, steps.length, rowH);
  const next = nextStepId(goal, progress, access, today);
  const { pos, segments, height, labelW } = layout;
  const stepDone = steps.map(({ step }) =>
    !hasFaces(goal)
      ? complete(countStep(progress, goal, step, today))
      : levelOf(progress, goal.id, step.id) !== null,
  );
  const won =
    steps.length > 0 &&
    steps.every(({ step }) =>
      !hasFaces(goal)
        ? complete(countStep(progress, goal, step, today))
        : levelOf(progress, goal.id, step.id) === 4,
    );
  const summit = pos[steps.length]!;
  const flags = signs(steps);
  return (
    <div
      ref={ref}
      className={s.map}
      style={
        { ...subjectVar(color), blockSize: height, '--label-w': `${labelW}px` } as CSSProperties
      }
      role="group"
      aria-label={`${t.map.label}: ${goal.title}`}
    >
      {width > 0 && (
        <>
          <svg className={s.svg} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
            {Array.from({ length: Math.ceil(width / 180) }, (_, i) => (
              <ellipse
                key={i}
                cx={i * 180 + 60}
                cy={height + 10}
                rx="140"
                ry={50 + (i % 3) * 18}
                className={s.hill}
              />
            ))}
            <path d={segments.join(' ')} className={s.trail} />
            <path
              d={segments.filter((_, i) => stepDone[i] && (stepDone[i + 1] ?? won)).join(' ')}
              className={s.walked}
            />
          </svg>
          <ol>
            {steps.map(({ step, index }) => {
              const p = pos[index]!,
                c = countStep(progress, goal, step, today),
                look = access.get(step.id) ?? 'open';
              const flag = flags.get(step.id);
              return (
                <li key={step.id}>
                  {flag && (
                    <span
                      className={s.flag}
                      style={{
                        insetBlockStart: p.y - 66,
                        insetInlineStart: Math.min(Math.max(p.x, 100), width - 100),
                      }}
                    >
                      {flag}
                    </span>
                  )}
                  <Stop
                    index={index + 1}
                    title={step.title}
                    look={look}
                    level={levelOf(progress, goal.id, step.id)}
                    next={next === step.id}
                    selected={selected === step.id}
                    secret={!!step.hidden && look !== 'open'}
                    mock={step.kind === 'mock'}
                    done={c.done}
                    total={c.total}
                    ticked={!hasFaces(goal) && complete(c)}
                    style={{ insetInlineStart: p.x, insetBlockStart: p.y - 29 }}
                    onSelect={() => onSelect(step.id)}
                    focusKey={`stop-${step.id}`}
                  />
                </li>
              );
            })}
          </ol>
          <div
            className={s.summit}
            style={{ insetInlineStart: summit.x, insetBlockStart: summit.y - 50 }}
            role="img"
            aria-label={won ? t.map.summitDone : t.map.summit}
          >
            <svg viewBox="0 0 90 80" width="90" height="80" aria-hidden="true">
              <path
                d="M5 78L40 18l12 18 8-10 25 52z"
                fill={won ? 'var(--subject)' : 'var(--c-locked)'}
              />
              <path d="M40 18l-7 12h14z" fill="var(--c-panel)" />
              <path d="M41 2v18" stroke="var(--c-ink)" strokeWidth="3" />
              <path
                d="M41 3h20l-5 5 5 5H41z"
                fill={won ? 'var(--c-sun)' : 'var(--c-panel)'}
                stroke="var(--c-ink)"
                strokeWidth="1.5"
              />
            </svg>
          </div>
        </>
      )}
    </div>
  );
}
