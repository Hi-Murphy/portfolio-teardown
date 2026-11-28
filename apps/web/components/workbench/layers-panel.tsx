import { ExternalLink } from '../external-link';
import type { LayerModel } from './tour-model';

const LAYER_CHIP =
  'inline-flex h-11 min-w-0 items-center gap-2 rounded-full border px-3 text-left text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
const LAYER_CHIP_SELECTED = 'border-accent bg-accent text-bg';
const LAYER_CHIP_IDLE =
  'border-line/60 bg-bg text-fg hover:border-accent hover:text-accent active:border-accent active:bg-surface';
const PART_LINK =
  'inline-flex min-h-11 items-center text-xs font-medium text-fg underline decoration-line underline-offset-4 hover:decoration-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

export interface LayersPanelProps {
  readonly layers: readonly LayerModel[];
  readonly focusedLayerId: string | null;
  /** The layer the Now box describes: the isolated layer, else the drawer's context layer. */
  readonly shownLayerId?: string | null;
  /** The clicked part, marked in the Now box with its links. */
  readonly activePartId?: string | null;
  readonly onToggleLayer?: (layerId: string) => void;
  readonly onPreviewLayer?: (layerId: string) => void;
}

export function LayersPanel({
  layers,
  focusedLayerId,
  shownLayerId = focusedLayerId,
  activePartId = null,
  onToggleLayer,
  onPreviewLayer,
}: LayersPanelProps) {
  const shown = layers.find((layer) => layer.id === shownLayerId);

  return (
    <div data-site-layers-panel="" className="flex min-w-0 flex-col gap-4">
      <div data-site-layer-chips="" className="flex flex-wrap content-start gap-2">
        {layers.map((layer, index) => {
          const selected = layer.id === focusedLayerId;

          return (
            <button
              key={layer.id}
              type="button"
              data-site-layer-chip={layer.id}
              aria-pressed={selected}
              className={`${LAYER_CHIP} ${selected ? LAYER_CHIP_SELECTED : LAYER_CHIP_IDLE}`}
              onClick={onToggleLayer === undefined ? undefined : () => onToggleLayer(layer.id)}
              onMouseEnter={
                onPreviewLayer === undefined ? undefined : () => onPreviewLayer(layer.id)
              }
            >
              <span className={`min-w-0 truncate ${selected ? 'text-bg' : 'text-fg'}`}>
                {`${index + 1} ${layer.name}`}
              </span>
              <span aria-hidden="true" className="opacity-55">
                ·
              </span>
              <span className={`shrink-0 font-mono ${selected ? 'text-bg/80' : 'text-muted'}`}>
                {`${layer.partCount} parts`}
              </span>
            </button>
          );
        })}
      </div>

      <div data-site-layer-now="" className="rounded border border-line/30 bg-bg/60 p-3">
        <p className="font-mono text-[0.625rem] uppercase tracking-[0.16em] text-muted">
          {shown === undefined ? 'Now' : shown.name}
        </p>
        <p
          data-site-layer-description=""
          aria-live="polite"
          className="mt-1 text-xs leading-snug text-muted"
        >
          {shown === undefined ? 'Pick a layer to isolate it.' : shown.description}
        </p>
        {shown === undefined ? null : (
          <ul
            data-site-layer-parts=""
            aria-label={`Parts in ${shown.name}`}
            className="mt-3 grid gap-y-2"
          >
            {shown.parts.map((part) => {
              const active = part.id === activePartId;

              return (
                <li
                  key={part.id}
                  data-site-layer-part={part.id}
                  aria-current={active ? 'true' : undefined}
                  className={`min-w-0 text-xs leading-snug ${
                    active ? 'rounded border border-accent bg-accent/10 p-2' : ''
                  }`}
                >
                  <span className={`font-medium ${active ? 'text-accent' : 'text-fg'}`}>
                    {part.name}
                  </span>
                  {part.summary === '' ? null : (
                    <span className="text-muted">{` — ${part.summary}`}</span>
                  )}
                  {active && part.links.length > 0 ? (
                    <span className="mt-1 flex flex-wrap gap-x-4">
                      {part.links.map((link) => (
                        <ExternalLink
                          key={`${link.label}-${link.url}`}
                          href={link.url}
                          className={PART_LINK}
                        >
                          {link.label}
                        </ExternalLink>
                      ))}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
