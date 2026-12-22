import IconX from '@tabler/icons-react/icons/IconX';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { t } from '../../i18n/index.ts';
import shared from '../shared.module.css';
import s from './Dialog.module.css';

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
  sheet?: boolean;
  centered?: boolean;
  hideTitle?: boolean;
  dismissable?: boolean;
}

/** Native modal dialog: traps focus, closes on Escape and scrim, returns focus to where it came from. */
export function Dialog({
  title,
  onClose,
  children,
  sheet,
  centered,
  hideTitle,
  dismissable = true,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId(),
    drag = useRef<number | null>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const el = ref.current!,
      back = document.activeElement as HTMLElement | null;
    const key = back?.dataset.focusKey;
    if (!el.open) el.showModal();
    return () => {
      el.close();
      // The element may have been drawn again in the meantime, so look it up by its key.
      queueMicrotask(() =>
        (back?.isConnected
          ? back
          : key
            ? document.querySelector<HTMLElement>(`[data-focus-key="${CSS.escape(key)}"]`)
            : null
        )?.focus({ preventScroll: true }),
      );
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`${s.dialog} ${sheet ? s.sheet : ''}`}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        close.current();
      }}
      onPointerDown={(e) => {
        if (dismissable && e.target === ref.current) {
          e.preventDefault();
          close.current();
        }
      }}
    >
      <div className={`${s.body} ${centered ? s.centered : ''}`}>
        {sheet && (
          <div
            className={s.grip}
            aria-hidden="true"
            onPointerDown={(e) => {
              drag.current = e.clientY;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (drag.current !== null)
                ref.current!.style.translate = `0 ${Math.max(0, e.clientY - drag.current)}px`;
            }}
            onPointerUp={(e) => {
              const d = drag.current === null ? 0 : e.clientY - drag.current;
              drag.current = null;
              ref.current!.style.translate = '';
              if (d > 80) close.current();
            }}
            onPointerCancel={() => {
              drag.current = null;
              ref.current!.style.translate = '';
            }}
          >
            <span />
          </div>
        )}
        <div className={hideTitle ? s.headBare : s.head}>
          <h2 id={id} className={hideTitle ? 'sr-only' : ''}>
            <span data-marker={hideTitle ? undefined : ''}>{title}</span>
          </h2>
          {!centered && (
            <button
              type="button"
              className={shared.icon}
              aria-label={t.common.close}
              onClick={onClose}
            >
              <IconX aria-hidden />
            </button>
          )}
        </div>
        {children}
      </div>
    </dialog>
  );
}
