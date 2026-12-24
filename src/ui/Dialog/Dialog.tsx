import IconX from '@tabler/icons-react/icons/IconX';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useToast } from '../../app/feedback.ts';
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
    drag = useRef<number | null>(null),
    pressedScrim = useRef(false),
    message = useToast();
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
        // A file input inside sends the same event when its picker is closed.
        if (e.target !== ref.current || !e.cancelable) return;
        e.preventDefault();
        onClose();
      }}
      onClose={(e) => {
        // The browser closes by itself on a repeated Escape. Only the parent decides, so open again.
        if (e.target !== ref.current || ref.current.open) return;
        ref.current.showModal();
        onClose();
      }}
      onPointerDown={(e) => {
        pressedScrim.current = e.target === ref.current;
      }}
      onClick={(e) => {
        // Closing before the click would let it press whatever lies under the dialog.
        if (dismissable && pressedScrim.current && e.target === ref.current) onClose();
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
              if (d > 80) onClose();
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
        {/* A modal dialog hides the page's own live region from screen readers. */}
        <div role="status" className="sr-only">
          {message}
        </div>
      </div>
    </dialog>
  );
}
