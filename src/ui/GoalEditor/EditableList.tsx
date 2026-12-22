import IconArrowDown from '@tabler/icons-react/icons/IconArrowDown';
import IconArrowUp from '@tabler/icons-react/icons/IconArrowUp';
import IconTrash from '@tabler/icons-react/icons/IconTrash';
import type { ReactNode } from 'react';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import s from './GoalEditor.module.css';

interface ListProps<T> {
  items: readonly T[];
  onChange: (items: T[]) => void;
  what: string;
  name: (item: T) => string;
  hidden?: (item: T) => boolean;
  children: (item: T, set: (patch: Partial<T>) => void, tools: ReactNode) => ReactNode;
}

/** Rows with move and delete buttons; the order is changed without dragging, so it works by keyboard. */
export function EditableList<T extends { id: string }>({
  items,
  onChange,
  what,
  name,
  hidden = () => false,
  children,
}: ListProps<T>) {
  const visible = items.filter((x) => !hidden(x));
  const move = (item: T, by: number) => {
    const other = visible[visible.indexOf(item) + by];
    if (other) onChange(items.map((x) => (x === item ? other : x === other ? item : x)));
  };
  return visible.map((item, i) => {
    const label = (verb: string) => `${t.editor.which(what, name(item) || String(i + 1))}, ${verb}`;
    const tools = (
      <span className={s.tools}>
        <button
          type="button"
          className={shared.icon}
          disabled={i === 0}
          aria-label={label(t.common.up)}
          onClick={() => move(item, -1)}
        >
          <IconArrowUp size={18} aria-hidden />
        </button>
        <button
          type="button"
          className={shared.icon}
          disabled={i === visible.length - 1}
          aria-label={label(t.common.down)}
          onClick={() => move(item, 1)}
        >
          <IconArrowDown size={18} aria-hidden />
        </button>
        <button
          type="button"
          className={shared.icon}
          aria-label={label(t.common.remove)}
          onClick={() => onChange(items.filter((x) => x !== item))}
        >
          <IconTrash size={18} aria-hidden />
        </button>
      </span>
    );
    return (
      <li key={item.id}>
        {children(
          item,
          (patch) => onChange(items.map((x) => (x === item ? { ...x, ...patch } : x))),
          tools,
        )}
      </li>
    );
  });
}
