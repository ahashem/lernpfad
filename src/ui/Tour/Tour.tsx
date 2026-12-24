import IconX from '@tabler/icons-react/icons/IconX';
import { useLayoutEffect, useRef, useState } from 'react';
import { useApp } from '../../app/context.ts';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import { ReadAloud } from '../StepPanel/ReadAloud.tsx';
import { findPart, place } from './place.ts';
import s from './Tour.module.css';

/**
 * Lights up one part of the page after the other and says what it is for. As a modal dialog it keeps
 * the page behind it out of reach, so nothing is ticked by accident.
 */
export function Tour({ onEnd }: { onEnd: () => void }) {
  const { data, stage } = useApp();
  const ref = useRef<HTMLDialogElement>(null),
    bubble = useRef<HTMLDivElement>(null),
    next = useRef<HTMLButtonElement>(null);
  const all = t.tour.stops[stage.tour];
  const [stops, setStops] = useState(all),
    [index, setIndex] = useState(0);
  const stop = stops[index],
    at = stop?.at,
    last = index === stops.length - 1;

  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    next.current!.focus();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only now is the page there to look at, when the tour was started from the other one
    setStops(all.filter((x) => findPart(x.at)));
    return () => el.close();
  }, [all]);
  useLayoutEffect(() => {
    const part = at && findPart(at);
    if (!part) return;
    const tall = part.offsetHeight > innerHeight / 2;
    part.scrollIntoView({ block: tall ? 'start' : 'center', behavior: 'instant' });
    const update = () => place(ref.current!, bubble.current!, at);
    update();
    const size = new ResizeObserver(update);
    size.observe(document.body);
    size.observe(bubble.current!);
    addEventListener('resize', update);
    addEventListener('scroll', update);
    return () => {
      size.disconnect();
      removeEventListener('resize', update);
      removeEventListener('scroll', update);
    };
  }, [at]);

  const go = () => {
    if (!last) return setIndex(index + 1);
    ref.current!.close();
    if (at) findPart(at)?.focus();
  };
  const text =
    stop && (at === 'today' ? `${t.tour.hello(data.profile.nickname)} ${stop.text}` : stop.text);
  return (
    <dialog
      ref={ref}
      className={s.tour}
      aria-label={t.tour.title}
      onClose={() => {
        // StrictMode closes and opens the dialog again on start. The event arrives after that.
        if (!ref.current?.open) onEnd();
      }}
    >
      {/* A tap on the part itself goes on too. The keyboard has the button in the bubble for that. */}
      <button
        type="button"
        className={s.light}
        tabIndex={-1}
        aria-label={t.common.next}
        onClick={go}
      />
      <span className={s.arrow} aria-hidden />
      <div ref={bubble} className={s.bubble}>
        <div className={s.text}>
          <p aria-live="polite">{text}</p>
          <button
            type="button"
            className={s.close}
            aria-label={t.tour.end}
            onClick={() => ref.current!.close()}
          >
            <IconX aria-hidden />
          </button>
        </div>
        <div className={shared.end}>
          <span className={s.count}>{t.common.of(index + 1, stops.length)}</span>
          {index > 0 && stage.tour !== 'first' && (
            <button type="button" className={shared.ghost} onClick={() => setIndex(index - 1)}>
              {t.common.back}
            </button>
          )}
          {stage.readAloud && text && <ReadAloud key={text} text={text} />}
          <button ref={next} type="button" className={shared.primary} onClick={go}>
            {last ? t.tour.go : t.common.next}
          </button>
        </div>
      </div>
    </dialog>
  );
}
