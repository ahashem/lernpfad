import { t } from '../../i18n/index.ts';
import { ParentButton } from '../Header/Header.tsx';
import s from './Share.module.css';

/** Where a child cannot go on alone: the button for parents. */
export function ParentGate() {
  return (
    <div className={s.gate} data-on-header>
      <ParentButton dot={false} />
      <p>{t.pack.askParent}</p>
    </div>
  );
}
