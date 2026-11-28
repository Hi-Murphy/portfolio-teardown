'use client';

import { useEffect, useRef } from 'react';

import { findTourFlow, tourStepAt, type TourFlow, type TourModelStatus } from './tour-model';
import { RestartIcon } from './workbench-icons';

const FLOW_CHOOSER = 'grid grid-cols-1 gap-2 rounded border border-line/40 bg-bg/60 p-2';
const FLOW_HEADER = 'min-w-0 rounded border border-line/40 bg-bg/60 p-3';
const FLOW_BUTTON =
  'min-w-0 rounded border p-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
const FLOW_BUTTON_SELECTED =
  'border-accent bg-accent/10 text-fg active:border-accent active:bg-accent/20';
const FLOW_BUTTON_IDLE =
  'border-transparent text-fg hover:border-line hover:bg-surface active:border-accent active:bg-surface';
const RESTART_BUTTON =
  'inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded border border-line/60 bg-bg px-3 text-xs font-semibold text-fg hover:border-accent hover:bg-surface hover:text-accent active:border-accent active:bg-surface active:text-accent disabled:cursor-not-allowed disabled:border-line/30 disabled:text-muted disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
const CHIP =
  'inline-flex h-11 shrink-0 items-center gap-2 rounded-full border px-3 font-mono text-[0.6875rem] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
const CHIP_SELECTED = 'border-accent bg-accent text-bg';
const CHIP_IDLE = 'border-line/60 bg-bg text-fg hover:border-accent hover:text-accent';

function FlowText({ flow }: { readonly flow: TourFlow }) {
  return (
    <>
      <span className="flex min-w-0 items-baseline gap-2">
        <span
          data-site-tour-flow-title=""
          className="min-w-0 truncate text-xs font-semibold text-fg"
        >
          {flow.title}
        </span>
        <span
          data-site-tour-flow-count=""
          className="shrink-0 font-mono text-[0.625rem] text-muted"
        >
          {`${flow.steps.length} steps`}
        </span>
      </span>
      <span
        data-site-tour-flow-description=""
        className="mt-0.5 line-clamp-2 text-[0.6875rem] leading-snug text-muted"
      >
        {flow.description}
      </span>
    </>
  );
}

export interface TourPanelProps {
  readonly flows: readonly TourFlow[];
  readonly flowId: string | null;
  readonly status: TourModelStatus;
  readonly step: number;
  readonly onSelectFlow: (flowId: string) => void;
  readonly onRestart: () => void;
  readonly onJump: (stepIndex: number) => void;
  readonly onHighlight: (componentId: string | null) => void;
}

export function TourPanel({
  flows,
  flowId,
  status,
  step,
  onSelectFlow,
  onRestart,
  onJump,
  onHighlight,
}: TourPanelProps) {
  const flow = findTourFlow(flows, flowId);
  const current = status === 'idle' ? undefined : tourStepAt(flow, step);
  const total = flow?.steps.length ?? 0;
  const currentChipRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    currentChipRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [current?.id, step]);

  return (
    <div data-site-tour-panel="" className="flex h-full min-w-0 flex-col gap-4">
      {flows.length === 1 && flows[0] !== undefined ? (
        <div data-site-tour-flow-header="" className={`${FLOW_HEADER} shrink-0`}>
          <FlowText flow={flows[0]} />
        </div>
      ) : (
        <div role="group" aria-label="Tour flow" className={`${FLOW_CHOOSER} shrink-0`}>
          {flows.map((candidate) => (
            <button
              key={candidate.id}
              type="button"
              data-site-control={`flow-${candidate.id}`}
              data-site-tour-flow-option={candidate.id}
              aria-pressed={flowId === candidate.id}
              className={`${FLOW_BUTTON} ${
                flowId === candidate.id ? FLOW_BUTTON_SELECTED : FLOW_BUTTON_IDLE
              }`}
              onClick={() => onSelectFlow(candidate.id)}
            >
              <FlowText flow={candidate} />
            </button>
          ))}
        </div>
      )}

      <div className="min-h-0 shrink-0 overflow-hidden rounded border border-line/30 bg-bg/60 p-3">
        <p className="font-mono text-[0.625rem] uppercase tracking-[0.16em] text-muted">Now</p>
        <p data-site-tour-now="" aria-live="polite" className="mt-0.5 text-xs leading-snug">
          {current === undefined ? (
            <span className="text-muted">Start the tour to walk the selected flow.</span>
          ) : (
            <>
              <span className="font-semibold text-fg">{current.name}</span>
              {current.summary === '' ? null : (
                <span className="text-muted">{` — ${current.summary}`}</span>
              )}
            </>
          )}
        </p>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-2">
        <p className="font-mono text-[0.625rem] uppercase tracking-[0.16em] text-muted">Steps</p>
        <button
          type="button"
          data-site-control="tour-restart"
          disabled={status === 'idle' || total === 0}
          className={RESTART_BUTTON}
          onClick={onRestart}
        >
          <RestartIcon />
          <span>Restart tour</span>
        </button>
      </div>

      <ol role="list" aria-label="Tour steps" className="flex flex-wrap gap-2">
        {(flow?.steps ?? []).map((candidate) => {
          const selected = current?.index === candidate.index;

          return (
            <li key={`${candidate.id}-${candidate.index}`} className="shrink-0">
              <button
                ref={selected ? currentChipRef : undefined}
                type="button"
                data-site-tour-chip={candidate.id}
                data-site-tour-index={candidate.index}
                aria-current={selected ? 'step' : undefined}
                title={`Step ${candidate.index + 1}: ${candidate.name}`}
                className={`${CHIP} ${selected ? CHIP_SELECTED : CHIP_IDLE}`}
                onClick={() => onJump(candidate.index)}
                onMouseEnter={() => onHighlight(candidate.id)}
                onMouseLeave={() => onHighlight(null)}
                onFocus={() => onHighlight(candidate.id)}
                onBlur={() => onHighlight(null)}
              >
                <span className={selected ? 'text-bg' : 'text-muted'}>{candidate.index + 1}</span>
                <span className="text-current">{candidate.name}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
