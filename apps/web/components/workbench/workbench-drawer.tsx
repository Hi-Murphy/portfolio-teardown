'use client';

import type { KeyboardEvent, ReactNode } from 'react';

import { CloseIcon } from './workbench-icons';

const CLOSE_BUTTON =
  'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded text-fg hover:bg-surface hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent';

export interface WorkbenchDrawerProps {
  readonly id: string;
  readonly open: boolean;
  readonly title: string;
  readonly onClose: () => void;
  readonly onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  readonly children?: ReactNode;
}

/**
 * The detail drawer (S21 B3 shell): a right-edge column from md up, a bottom sheet below. It sits
 * beside the canvas instead of over it, so the canvas re-fits and no callout is ever covered.
 */
export function WorkbenchDrawer({
  id,
  open,
  title,
  onClose,
  onKeyDown,
  children,
}: WorkbenchDrawerProps) {
  return (
    <aside
      id={id}
      data-site-drawer=""
      aria-labelledby={`${id}-title`}
      hidden={!open}
      className="flex h-[40%] min-h-0 shrink-0 flex-col border-t border-line/40 bg-bg md:h-auto md:w-80 md:border-l md:border-t-0"
      onKeyDown={onKeyDown}
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line/30 py-1 pl-4 pr-1">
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
