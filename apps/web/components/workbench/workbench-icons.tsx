import type { ReactNode } from 'react';

interface GlyphProps {
  readonly children: ReactNode;
}

function Glyph({ children }: GlyphProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="h-4 w-4 shrink-0"
    >
      {children}
    </svg>
  );
}

export function ExploreIcon() {
  return (
    <Glyph>
      <path d="M9 4H4v5M15 4h5v5M4 15v5h5M20 15v5h-5" />
      <path d="m9 9-5-5M15 9l5-5M9 15l-5 5M15 15l5 5" />
    </Glyph>
  );
}

export function CollapseIcon() {
  return (
    <Glyph>
      <path d="M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5" />
      <path d="m9 9-5-5M15 9l5-5M9 15l-5 5M15 15l5 5" />
    </Glyph>
  );
}

export function RotateLeftIcon() {
  return (
    <Glyph>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </Glyph>
  );
}

export function RotateRightIcon() {
  return (
    <Glyph>
      <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
      <path d="M21 3v5h-5" />
    </Glyph>
  );
}

export function ZoomOutIcon() {
  return (
    <Glyph>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M7.5 10.5h6M20.5 20.5 15 15" />
    </Glyph>
  );
}

export function ZoomResetIcon() {
  return (
    <Glyph>
      <path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5" />
      <circle cx="12" cy="12" r="3" />
    </Glyph>
  );
}

export function ZoomInIcon() {
  return (
    <Glyph>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M7.5 10.5h6M10.5 7.5v6M20.5 20.5 15 15" />
    </Glyph>
  );
}

export function CaseStudyIcon() {
  return (
    <Glyph>
      <path d="M6 3h9l4 4v14H6z" />
      <path d="M14 3v5h5M9 12h6M9 16h6" />
    </Glyph>
  );
}

export function PlayIcon() {
  return (
    <Glyph>
      <path d="m8 5 11 7-11 7z" />
    </Glyph>
  );
}

export function PauseIcon() {
  return (
    <Glyph>
      <path d="M9 5v14M15 5v14" />
    </Glyph>
  );
}

export function PreviousIcon() {
  return (
    <Glyph>
      <path d="M6 5v14M18 6l-8 6 8 6z" />
    </Glyph>
  );
}

export function NextIcon() {
  return (
    <Glyph>
      <path d="M18 5v14M6 6l8 6-8 6z" />
    </Glyph>
  );
}

export function RestartIcon() {
  return (
    <Glyph>
      <path d="M4 12a8 8 0 1 0 2.7-6L4 8.5" />
      <path d="M4 4v4.5h4.5" />
    </Glyph>
  );
}

export function LayersIcon() {
  return (
    <Glyph>
      <path d="m12 4 8 4-8 4-8-4 8-4Z" />
      <path d="m4 12 8 4 8-4M4 16l8 4 8-4" />
    </Glyph>
  );
}

export function FlowsIcon() {
  return (
    <Glyph>
      <circle cx="6" cy="6" r="2" />
      <circle cx="18" cy="18" r="2" />
      <path d="M8 6h4a4 4 0 0 1 4 4v4" />
      <path d="m13 11 3 3 3-3" />
    </Glyph>
  );
}

export function DrawerIcon() {
  return (
    <Glyph>
      <rect x="3" y="4" width="18" height="16" rx="1.5" />
      <path d="M15 4v16" />
    </Glyph>
  );
}

export function CloseIcon() {
  return (
    <Glyph>
      <path d="M6 6l12 12M18 6 6 18" />
    </Glyph>
  );
}
