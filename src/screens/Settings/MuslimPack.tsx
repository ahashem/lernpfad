import { useApp, useWords } from '../../app/context.ts';
import { attempt } from '../../app/feedback.ts';
import { STAGES } from '../../config/stages.ts';
import { addRoutineOnce, makeRoutine } from '../../db/goals.ts';
import { hasRoutine } from '../../domain/routine.ts';
import { t } from '../../i18n/index.ts';
import shared from '../../ui/shared.module.css';

/** The routines that fit this child's stage, taken over as one daily routine. */
export function MuslimPack() {
  const { data, stage } = useApp();
  const { title, note, forGrades, add, added, routines } = useWords(t.muslimPack);
  const things = routines[stage.id];
  return (
    <section className={shared.stack} aria-label={title}>
      <h2>{title}</h2>
      <p>
        {forGrades(...STAGES[stage.id].grades)} {note}
      </p>
      <ul>
        {things.map(({ text, source }) => (
          <li key={text}>
            {text}
            {source && <small className={shared.help}> ({source})</small>}
          </li>
        ))}
      </ul>
      {hasRoutine(data.goals, title) ? (
        <p role="status">{added}</p>
      ) : (
        <div>
          <button
            type="button"
            className={shared.btn}
            onClick={() =>
              void attempt(
                addRoutineOnce(
                  makeRoutine(
                    data.profile.id,
                    title,
                    things.map((x) => x.text),
                  ),
                ),
              )
            }
          >
            {add}
          </button>
        </div>
      )}
    </section>
  );
}
