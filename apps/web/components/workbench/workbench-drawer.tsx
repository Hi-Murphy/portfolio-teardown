'use client';

import { useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';

import { CloseIcon } from './workbench-icons';

const CLOSE_BUTTON =
  'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded text-fg hover:bg-surface hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent';

// A downward drag past this share of the sheet's height dismisses it (phones only, S21 B5).
const DISMISS_SHARE = 0.3;
const MD_UP = '(min-width: 48rem)';

export interface WorkbenchDrawerProps {
  readonly id: string;
  readonly open: boolean;
  readonly title: string;
  readonly onClose: () => void;
  readonly onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  readonly children?: ReactNode;
}

/**
 * The detail drawer (S21 B3): a right-edge column from md up, a 40 %-height bottom sheet with a drag
 * handle below. It sits beside the canvas instead of over it, so the canvas re-fits and no callout is
 * ever covered. Closed by default; Escape or × closes it and the caller returns focus.
 */
export function WorkbenchDrawer({
  id,
  open,
  title,
  onClose,
  onKeyDown,
  children,
}: WorkbenchDrawerProps) {
  const asideRef = useRef<HTMLElement>(null);
  const dragRef = useRef<{ readonly startY: number; offset: number } | null>(null);

  const onHandlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    // The header row is the drag area below md; the close button keeps its own tap.
    if (window.matchMedia(MD_UP).matches) return;
    if (event.target instanceof Element && event.target.closest('button') !== null) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { startY: event.clientY, offset: 0 };
  };

  const onHandlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;

    if (drag === null) return;

    drag.offset = Math.max(0, event.clientY - drag.startY);
    asideRef.current?.style.setProperty('translate', `0 ${drag.offset}px`);
  };

  const endDrag = () => {
    const drag = dragRef.current;
    const aside = asideRef.current;

    dragRef.current = null;
    aside?.style.removeProperty('translate');

    if (drag !== null && aside !== null && drag.offset > aside.offsetHeight * DISMISS_SHARE) {
      onClose();
    }
  };

  return (
    <aside
      ref={asideRef}
      id={id}
      data-site-drawer=""
      aria-labelledby={`${id}-title`}
      hidden={!open}
      className="flex h-[40%] min-h-0 shrink-0 flex-col border-t border-line/40 bg-bg md:h-auto md:w-80 md:border-l md:border-t-0"
      onKeyDown={onKeyDown}
    >
      <div
        data-site-drawer-header=""
        className="relative flex shrink-0 items-center justify-between gap-2 border-b border-line/30 py-1 pl-4 pr-1 max-md:cursor-grab max-md:touch-none"
        onPointerDown={onHandlePointerDown}
        onPointerMove={onHandlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <span
          data-site-drawer-handle=""
          aria-hidden="true"
          className="absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 rounded-full bg-line/60 md:hidden"
        />
        <h2
          id={`${id}-title`}
          className="font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-muted"
        >
          {title}
        </h2>
        <button
          type="button"
          data-site-control="drawer-close"
          aria-label="Close details"
          title="Close details"
          className={CLOSE_BUTTON}
          onClick={onClose}
        >
          <CloseIcon />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
    </aside>
  );
}
