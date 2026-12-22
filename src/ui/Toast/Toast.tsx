import { useEffect, useRef } from 'react';
import s from './Toast.module.css';

/** The live region is always there, so screen readers notice new text. As a popover it also shows above open dialogs. */
export function Toast({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el?.showPopover) return;
    if (el.matches(':popover-open')) el.hidePopover();
    if (text) el.showPopover();
  }, [text]);
  return (
    <>
      <div role="status" className="sr-only">
        {text}
      </div>
      <div ref={ref} popover="manual" className={s.toast} aria-hidden="true">
        <span>{text}</span>
      </div>
    </>
  );
}
