import type { ReactNode } from 'react';
import type { Pack, PackGoal, PackSubject } from '../../db/packSchema.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import { Books, GoalDetails, lineWith, SubjectTitle, Topics } from './PackPreview.tsx';
import s from './Share.module.css';

/** A tick for one test or routine, or for all of a subject. */
function Tick({
  label,
  ticked,
  partly = false,
  disabled,
  onChange,
}: {
  label: string;
  ticked: boolean;
  partly?: boolean;
  disabled: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <label className={`${shared.check} ${s.tick}`}>
      <input
        type="checkbox"
        aria-label={label}
        checked={ticked && !partly}
        disabled={disabled}
        ref={(input) => {
          if (input) input.indeterminate = partly;
        }}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  );
}

export interface PackListProps {
  pack: Pack;
  /** The entries without a tick, each as `keyOf` names it. */
  off: ReadonlySet<string>;
  onChange: (off: Set<string>) => void;
  /** Why an entry cannot be ticked. */
  blocked: (subject: number, goal: PackGoal) => string | undefined;
  /** What stands behind the name of a subject, and above its tests. */
  tag: (subject: number) => ReactNode;
  above: (subject: number) => ReactNode;
  /** What stands below a test or routine. */
  under?: (subject: number, goal: number) => ReactNode;
  /** A word to highlight, where the sender looks for it. */
  word?: string;
  /** Without the name and class of the pack. */
  bare?: boolean;
}
export const keyOf = (subject: number, goal: number): string => `${subject}.${goal}`;

function Subject({ subject, at, ...p }: PackListProps & { subject: PackSubject; at: number }) {
  const line = lineWith(p.word ?? '');
  const free = subject.goals.flatMap((g, i) => (p.blocked(at, g) ? [] : [keyOf(at, i)]));
  const ticked = free.filter((key) => !p.off.has(key));
  const set = (keys: string[], on: boolean) => {
    const off = new Set(p.off);
    for (const key of keys) {
      if (on) off.delete(key);
      else off.add(key);
    }
    p.onChange(off);
  };
  return (
    <li className={shared.panel}>
      <div className={s.entry}>
        {subject.goals.length > 0 && (
          <Tick
            label={subject.name ?? t.packView.noSubject}
            ticked={ticked.length > 0}
            partly={ticked.length > 0 && ticked.length < free.length}
            disabled={!free.length}
            onChange={(on) => set(free, on)}
          />
        )}
        <details>
          <summary className={s.summary}>
            <SubjectTitle subject={subject} line={line} /> {p.tag(at)}
          </summary>
          <div className={shared.stack}>
            {p.above(at)}
            <Books subject={subject} line={line} />
            {subject.goals.map((goal, i) => {
              const why = p.blocked(at, goal);
              return (
                <div key={i} className={s.entry}>
                  <Tick
                    label={goal.title}
                    ticked={!why && !p.off.has(keyOf(at, i))}
                    disabled={!!why}
                    onChange={(on) => set([keyOf(at, i)], on)}
                  />
                  <div className={s.row}>
                    <details>
                      <summary className={s.summary}>
                        <b>{line(goal.title)}</b>
                        {why && <span className={shared.help}> {why}</span>}
                      </summary>
                      <GoalDetails goal={goal} line={line} />
                    </details>
                    {p.under?.(at, i)}
                  </div>
                </div>
              );
            })}
            <Topics subject={subject} line={line} />
          </div>
        </details>
      </div>
    </li>
  );
}

/** The preview with a tick for each subject and each test or routine. */
export function PackList(p: PackListProps) {
  const { title, grade, subjects } = p.pack;
  return (
    <div className={`${shared.stack} ${s.preview}`}>
      {!p.bare && (
        <>
          <p>
            <b>{title}</b>
          </p>
          {grade && <p className={shared.help}>{t.importPath.forGrade(grade)}</p>}
        </>
      )}
      <ul className={shared.stack}>
        {subjects.map((subject, i) => (
          <Subject key={i} {...p} subject={subject} at={i} />
        ))}
      </ul>
    </div>
  );
}
