'use client';

import type { KeyboardEvent, Ref } from 'react';

import type { ExploreMode, RailPosition, TourModelStatus } from './tour-model';
import {
  CaseStudyIcon,
  CollapseIcon,
  DrawerIcon,
  ExploreIcon,
  FlowsIcon,
  LayersIcon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  PreviousIcon,
  RotateLeftIcon,
  RotateRightIcon,
  ZoomInIcon,
  ZoomOutIcon,
  ZoomResetIcon,
} from './workbench-icons';

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
const ICON_BUTTON = `inline-flex h-11 w-11 shrink-0 items-center justify-center rounded border border-line/60 bg-bg text-fg hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:border-line/30 disabled:text-muted disabled:opacity-45 ${FOCUS_RING}`;
const ICON_SELECTED = 'border-accent bg-accent/10 text-accent';
const CONTROL_GROUP =
  'inline-flex shrink-0 items-center overflow-hidden rounded border border-line/60 bg-bg';
const GROUP_BUTTON_BASE =
  'inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 border-l border-line/60 first:border-l-0 disabled:cursor-not-allowed disabled:text-muted disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent';
const GROUP_BUTTON = `${GROUP_BUTTON_BASE} text-fg hover:bg-surface hover:text-accent`;
const GROUP_SELECTED = `${GROUP_BUTTON_BASE} bg-accent text-bg hover:bg-accent/90`;
const MODES = [
  { id: 'layers', label: 'Layers' },
  { id: 'flows', label: 'Flows' },
] as const satisfies readonly { readonly id: ExploreMode; readonly label: string }[];

export interface WorkbenchRailProps {
  readonly position: RailPosition;
  readonly drawerOpen: boolean;
  readonly drawerId: string;
  readonly drawerTriggerRef: Ref<HTMLButtonElement>;
  readonly onToggleDrawer: () => void;
  readonly onDrawerKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  readonly mode: ExploreMode;
  readonly onModeChange: (mode: ExploreMode) => void;
  readonly status: TourModelStatus;
  readonly step: number;
  readonly total: number;
  readonly canPlay: boolean;
  readonly onPrevious: () => void;
  readonly onTogglePlayback: () => void;
  readonly onNext: () => void;
  readonly can: {
    readonly zoomIn: boolean;
    readonly zoomOut: boolean;
    readonly zoomReset: boolean;
  };
  readonly onRotateLeft: () => void;
  readonly onRotateRight: () => void;
  readonly onZoomOut: () => void;
  readonly onZoomReset: () => void;
  readonly onZoomIn: () => void;
  readonly caseStudyOpen: boolean;
  readonly caseStudyControlsId: string;
  readonly onToggleCaseStudy: () => void;
  readonly target: 'imploded' | 'exploded';
  readonly onToggle: () => void;
}

/**
 * The one control bar (S21 B2). DOM order is the documented keyboard order: position → mode →
 * playback → rotate → zoom → case study → collapse.
 */
export function WorkbenchRail({
  position,
  drawerOpen,
  drawerId,
  drawerTriggerRef,
  onToggleDrawer,
  onDrawerKeyDown,
  mode,
  onModeChange,
  status,
  step,
  total,
  canPlay,
  onPrevious,
  onTogglePlayback,
  onNext,
  can,
  onRotateLeft,
  onRotateRight,
  onZoomOut,
  onZoomReset,
  onZoomIn,
  caseStudyOpen,
  caseStudyControlsId,
  onToggleCaseStudy,
  target,
  onToggle,
}: WorkbenchRailProps) {
  const playing = status === 'playing';
  const touring = mode === 'flows' && status !== 'idle';
  const playbackLabel = playing ? 'Pause tour' : status === 'paused' ? 'Resume tour' : 'Start tour';
  const exploded = target === 'exploded';
  const flowsActive = mode === 'flows';
  const toggleLabel = exploded ? 'Implode teardown' : 'Explode teardown';

  return (
    <div
      data-site-rail-controls=""
      role="group"
      aria-label="Teardown controls"
      className="flex h-full min-w-0 flex-col gap-1.5 p-2 md:flex-row md:items-center md:gap-2"
    >
      <div className="flex min-w-0 flex-1 items-center gap-1.5 md:gap-2">
        <button
          ref={drawerTriggerRef}
          type="button"
          data-site-control="drawer"
          data-site-drawer-trigger=""
          aria-expanded={drawerOpen}
          aria-controls={drawerId}
          title={drawerOpen ? 'Hide details' : 'Show details'}
          className={`mr-auto inline-flex h-11 min-w-0 flex-1 items-center gap-2 rounded border px-3 text-left text-xs md:max-w-sm ${FOCUS_RING} ${
            drawerOpen
              ? ICON_SELECTED
              : 'border-line/60 bg-bg text-fg hover:border-accent hover:text-accent'
          }`}
          onClick={onToggleDrawer}
          onKeyDown={onDrawerKeyDown}
        >
          <DrawerIcon />
          <span
            data-site-rail-position=""
            className="line-clamp-2 min-w-0 text-[0.6875rem] leading-tight md:line-clamp-1 md:text-xs"
          >
            {position.count === null ? null : (
              <>
                <span className="font-mono text-muted">{position.count}</span>
                <span aria-hidden="true" className="opacity-55">
                  {' · '}
                </span>
              </>
            )}
            <span className="font-medium">{position.label}</span>
          </span>
          <span className="sr-only">{drawerOpen ? ', hide details' : ', show details'}</span>
        </button>

        <div role="group" aria-label="Explore mode" className={CONTROL_GROUP}>
          {MODES.map((candidate) => {
            const selected = mode === candidate.id;

            return (
              <button
                key={candidate.id}
                type="button"
                data-site-control={`mode-${candidate.id}`}
                aria-pressed={selected}
                title={candidate.label}
                className={`${selected ? GROUP_SELECTED : GROUP_BUTTON} lg:px-3`}
                onClick={() => {
                  if (!selected) onModeChange(candidate.id);
                }}
              >
                {candidate.id === 'layers' ? <LayersIcon /> : <FlowsIcon />}
                <span className="sr-only text-xs font-semibold lg:not-sr-only">
                  {candidate.label}
                </span>
              </button>
            );
          })}
        </div>

        <div role="group" aria-label="Tour playback" className={CONTROL_GROUP}>
          <button
            type="button"
            data-site-control="tour-prev"
            aria-label="Previous step"
            title="Previous step"
            disabled={status === 'idle' || step <= 0}
            className={GROUP_BUTTON}
            onClick={onPrevious}
          >
            <PreviousIcon />
          </button>
          <button
            type="button"
            data-site-control="tour-play"
            aria-label={playbackLabel}
            title={playbackLabel}
            aria-pressed={playing}
            disabled={!canPlay}
            className={GROUP_SELECTED}
            onClick={onTogglePlayback}
          >
            {playing ? <PauseIcon /> : <PlayIcon />}
          </button>
          <button
            type="button"
            data-site-control="tour-next"
            aria-label="Next step"
            title="Next step"
            disabled={total === 0 || step >= total - 1}
            className={GROUP_BUTTON}
            onClick={onNext}
          >
            <NextIcon />
          </button>
        </div>
        <p data-site-tour-position="" aria-live="polite" className="sr-only">
          {touring ? `Step ${step + 1} of ${total}` : ''}
        </p>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-1.5 md:justify-end md:gap-2">
        <div role="group" aria-label="Rotate view" className={CONTROL_GROUP}>
          <button
            type="button"
            data-site-control="rotate-left"
            aria-label="Rotate left"
            title="Rotate left"
            className={GROUP_BUTTON}
            onClick={onRotateLeft}
          >
            <RotateLeftIcon />
          </button>
          <button
            type="button"
            data-site-control="rotate-right"
            aria-label="Rotate right"
            title="Rotate right"
            className={GROUP_BUTTON}
            onClick={onRotateRight}
          >
            <RotateRightIcon />
          </button>
        </div>

        <div role="group" aria-label="Zoom view" className={CONTROL_GROUP}>
          <button
            type="button"
            data-site-control="zoom-out"
            aria-label="Zoom out"
            title="Zoom out"
            disabled={!can.zoomOut}
            className={GROUP_BUTTON}
            onClick={onZoomOut}
          >
            <ZoomOutIcon />
          </button>
          <button
            type="button"
            data-site-control="zoom-reset"
            aria-label="Reset zoom"
            title="Reset zoom"
            disabled={!can.zoomReset}
            className={GROUP_BUTTON}
            onClick={onZoomReset}
          >
            <ZoomResetIcon />
          </button>
          <button
            type="button"
            data-site-control="zoom-in"
            aria-label="Zoom in"
            title="Zoom in"
            disabled={!can.zoomIn}
            className={GROUP_BUTTON}
            onClick={onZoomIn}
          >
            <ZoomInIcon />
          </button>
        </div>

        <button
          type="button"
          data-site-control="case-study"
          aria-label="Case study"
          title="Case study"
          aria-expanded={caseStudyOpen}
          aria-controls={caseStudyControlsId}
          className={`${ICON_BUTTON} ${caseStudyOpen ? ICON_SELECTED : ''}`}
          onClick={onToggleCaseStudy}
        >
          <CaseStudyIcon />
        </button>

        <button
          type="button"
          data-site-control="toggle"
          aria-pressed={exploded}
          aria-label={toggleLabel}
          aria-describedby={flowsActive ? 'site-implode-hint' : undefined}
          title={flowsActive ? 'Switch to Layers to implode' : toggleLabel}
          disabled={flowsActive}
          className={ICON_BUTTON}
          onClick={onToggle}
        >
          {exploded ? <CollapseIcon /> : <ExploreIcon />}
        </button>
        {flowsActive ? (
          <span id="site-implode-hint" className="sr-only">
            Switch to Layers to implode
          </span>
        ) : null}
      </div>
    </div>
  );
}
