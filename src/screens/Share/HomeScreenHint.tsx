import { attempt, toast } from '../../app/feedback.ts';
import { isIos, isStandalone } from '../../app/hooks.ts';
import { SHELF_PATH } from '../../config/paths.ts';
import { useWords } from '../../app/context.ts';
import { t } from '../../i18n/index.ts';
import shared from '../../ui/shared.module.css';

/** On an iPhone a tapped link opens in Safari, which keeps its data apart from the home screen. */
export function HomeScreenHint({ path }: { path: string }) {
  const words = useWords(t.shelf);
  // A kept pack is already in the app where it is wanted.
  if (path.startsWith(SHELF_PATH) || !isIos() || isStandalone()) return null;
  const copy = () => {
    const link = `${location.href.split(/[?#]/)[0]}#${path}`;
    void attempt(navigator.clipboard.writeText(link).then(() => toast(t.share.copied)));
  };
  return (
    <aside className={`${shared.panel} ${shared.stack}`}>
      <p>{words.homeScreen}</p>
      <button type="button" className={shared.btn} onClick={copy}>
        {t.shelf.copy}
      </button>
    </aside>
  );
}
