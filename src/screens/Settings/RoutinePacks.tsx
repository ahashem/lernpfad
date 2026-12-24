import IconPlus from '@tabler/icons-react/icons/IconPlus';
import { useState } from 'react';
import { useApp, useWords } from '../../app/context.ts';
import { attempt, notice, toast } from '../../app/feedback.ts';
import { addRoutineOnce, makeRoutine } from '../../db/goals.ts';
import { hasRoutine, routineDays } from '../../domain/routine.ts';
import { planDays } from '../../domain/today.ts';
import type { RoutinePack } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { DayButtons } from '../../ui/Plan/DayButtons.tsx';
import shared from '../../ui/shared.module.css';
import s from './Settings.module.css';

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const goalsOf = ({ pack }: RoutinePack) => pack.subjects.flatMap((x) => x.goals);
const thingsOf = (routine: RoutinePack): string[] =>
  goalsOf(routine).flatMap((g) => g.sections.flatMap((y) => y.steps.map((step) => step.title)));

/** Such as "Mo bis Fr". The suggested days follow each other, also over the weekend. */
function when(days: readonly number[] = EVERY_DAY): string {
  const name = (day: number) => t.common.weekdaysShort[day % 7]!;
  const first = days.find((day) => !days.includes((day + 6) % 7));
  return first === undefined
    ? t.packsPage.everyDay
    : t.packsPage.fromTo(name(first), name(first + days.length - 1));
}

/** What belongs to the routine and on which days, before it is taken over. */
function Pick({ routine }: { routine: RoutinePack }) {
  const { data, ctx, stage } = useApp();
  const words = useWords(t.packsPage);
  const { id, nickname } = data.profile;
  const [off, setOff] = useState<ReadonlySet<string>>(new Set()),
    [picked, setPicked] = useState(routine.days ?? EVERY_DAY);
  const all = thingsOf(routine),
    source = goalsOf(routine)[0]?.source,
    things = all.filter((text) => !off.has(text));
  const { days, closed } = routineDays(
    picked,
    things.length,
    planDays(data, ctx.today, stage.planPerDay),
  );
  const add = async () => {
    const goal = makeRoutine(id, routine.pack.title, things, days),
      room = { today: ctx.today, perDay: stage.planPerDay };
    if (await addRoutineOnce(goal, room)) toast(t.adopt.done);
    else notice(t.plan.taken);
  };
  return (
    <div className={s.body}>
      <fieldset>
        <legend className={shared.help}>{t.packsPage.what}</legend>
        {all.map((text) => (
          <label key={text} className={shared.check}>
            <input
              type="checkbox"
              checked={!off.has(text)}
              onChange={(e) =>
                setOff(
                  new Set(e.target.checked ? [...off].filter((x) => x !== text) : [...off, text]),
                )
              }
            />
            {text}
          </label>
        ))}
      </fieldset>
      {source && <p className={shared.help}>{t.packsPage.basedOn(source)}</p>}
      <fieldset>
        <legend className={shared.help}>{t.editor.weekdays}</legend>
        <DayButtons
          days={days}
          blocked={closed}
          // A closed day stays picked, so that it counts again once nothing closes it.
          onChange={(open) => setPicked([...open, ...picked.filter((day) => closed[day])])}
        />
      </fieldset>
      <button
        type="button"
        className={shared.primary}
        disabled={!things.length || !days.length}
        onClick={() => void attempt(add())}
      >
        {words.take(nickname)}
      </button>
    </div>
  );
}

/** The daily routines for this child's stage. Nothing is added unasked. */
export function RoutinePacks() {
  const { data, routines } = useApp();
  const words = useWords(t.packsPage);
  if (!routines.length) return null;
  return (
    <section className={shared.stack} aria-label={t.packsPage.routines}>
      <h2>{t.packsPage.routines}</h2>
      <p>{words.routinesFor(data.profile.nickname)}</p>
      {routines.map((routine) => {
        const { title } = routine.pack;
        if (hasRoutine(data.goals, title))
          return (
            <div key={title} className={s.routine}>
              <b>{title}</b>
              <p className={shared.help}>{t.packsPage.running}</p>
            </div>
          );
        return (
          <details key={title} className={s.routine}>
            <summary>
              <span>
                <b>{title}</b>
                <br />
                <span className={shared.help}>
                  {t.packsPage.tasks(thingsOf(routine).length, when(routine.days))}
                </span>
              </span>
              <IconPlus size={24} aria-hidden />
            </summary>
            <Pick routine={routine} />
          </details>
        );
      })}
    </section>
  );
}
