import IconMapPin from '@tabler/icons-react/icons/IconMapPin';
import { useApp } from '../../app/context.ts';
import type { ID } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { SubjectGlyph, subjectVar } from '../Icon/SubjectIcon.tsx';
import shared from '../shared.module.css';
import s from './SubjectRail.module.css';

export function SubjectRail({
  selected,
  onSelect,
}: {
  selected: ID | null;
  onSelect: (id: ID | null) => void;
}) {
  const { data } = useApp();
  const count = (id: ID) =>
    data.goals.filter((g) => g.subjectId === id && !g.doneAt && !g.shelvedIn).length;
  const list = data.subjects.filter((x) => !x.archived);
  const items = [
    {
      id: null as ID | null,
      name: t.allSubjects[0],
      short: t.allSubjects[1],
      color: undefined,
      icon: '',
      n: 0,
    },
    ...list.map((x) => ({
      id: x.id,
      name: x.name,
      short: x.short,
      color: x.color,
      icon: x.icon,
      n: count(x.id),
    })),
  ];
  return (
    <nav className={s.rail} aria-label={t.subjects.title}>
      <ul>
        {items.map((x) => (
          <li key={x.id ?? 'all'}>
            <button
              type="button"
              className={s.item}
              style={subjectVar(x.color)}
              aria-current={selected === x.id ? 'true' : undefined}
              aria-label={x.n ? `${x.name}, ${t.subjects.open(x.n)}` : x.name}
              onClick={() => onSelect(x.id)}
            >
              <span className={`${shared.badge} ${s.icon}`}>
                {x.id ? (
                  <SubjectGlyph icon={x.icon} size={20} />
                ) : (
                  <IconMapPin size={20} aria-hidden />
                )}
              </span>
              <span className={s.name}>{x.name}</span>
              <span className={s.short}>{x.short}</span>
              {x.n > 0 && <span className={s.count}>{x.n}</span>}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
