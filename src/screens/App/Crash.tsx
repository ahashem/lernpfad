import { t } from '../../i18n/index.ts';
import s from './App.module.css';

export const Crash = ({ text = t.app.crash }: { text?: string }) => (
  <main className={s.crash}>
    <p role="alert">{text}</p>
    <button type="button" className={s.reload} onClick={() => location.reload()}>
      {t.app.reload}
    </button>
  </main>
);
