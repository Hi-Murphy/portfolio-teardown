import type { Project } from 'xploder';

import { POSTER_FADE_CLASS } from '../hero/hero-classes';
import { ProjectOutline } from '../project-outline';
import { TeardownPoster } from '../teardown-poster';
import { buildLayerModels } from './tour-model';
import { WorkbenchLoader } from './workbench-loader';

const RAIL_STATIC_CSS = '[data-site-rail-live] > [data-site-rail-static]{display:none}';
const NOSCRIPT_CSS =
  '[data-site-loading],[data-site-rail],[data-site-control="explore-3d"]{display:none!important}';
const EXPLORE_CONTROL_CLASS =
  'peer-data-[site-live-state=revealed]:hidden absolute left-1/2 top-1/2 z-10 inline-flex min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-2 whitespace-nowrap rounded border border-accent bg-accent px-5 text-sm font-semibold text-bg hover:border-fg hover:bg-accent/90 active:border-fg active:bg-accent/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

function CubeIcon() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
      <path d="m4 7.5 8 4.5 8-4.5M12 12v9" />
    </svg>
  );
}

function projectMetaLine(project: Project): string | undefined {
  const parts = [project.meta.year?.toString(), project.meta.role].filter(
    (part): part is string => part !== undefined,
  );

  return parts.length > 0 ? parts.join(' · ') : undefined;
}

export interface WorkbenchProps {
  readonly project: Project;
}

/**
 * The project stage (S21 B1): title on a scrim, then the viewport, then the one rail. The title takes
 * a band above the canvas below lg and a left column beside it from lg up, so it never covers the model.
 * On phones the band steps aside (visually only) while the detail sheet is open (S21 B5).
 */
export function Workbench({ project }: WorkbenchProps) {
  const layers = buildLayerModels(project);
  const metaLine = projectMetaLine(project);

  return (
    <div data-site-workbench="" className="min-w-0">
      <div
        data-site-stage=""
        className="group/stage relative flex h-[68svh] min-w-0 flex-col overflow-hidden border-y border-line/30 bg-surface md:h-[70svh]"
      >
        <div
          data-site-stage-title=""
          className="relative z-20 shrink-0 px-4 pt-3 max-md:group-data-[site-drawer-open]/stage:sr-only sm:px-6 lg:absolute lg:left-0 lg:top-0 lg:w-88 lg:p-6"
        >
          <div className="w-fit max-w-full rounded bg-surface/90 lg:px-4 lg:py-3">
            <h1 className="text-2xl font-semibold leading-tight tracking-tight text-fg sm:text-3xl lg:text-4xl">
              {project.meta.name}
            </h1>
            {project.meta.tagline === undefined ? null : (
              <p className="mt-1 max-w-[62ch] text-sm leading-snug text-muted sm:text-base">
                {project.meta.tagline}
              </p>
            )}
            {metaLine === undefined ? null : (
              <p className="mt-1 font-mono text-[0.6875rem] leading-snug text-muted">{metaLine}</p>
            )}
          </div>
        </div>
        <div className="relative flex min-h-0 flex-1 flex-col md:flex-row">
          <div data-site-viewport="" className="relative min-h-0 min-w-0 flex-1 lg:ml-88">
            <p data-site-loading="" className="sr-only">
              Loading teardown…
            </p>
            <WorkbenchLoader slug={project.meta.slug} />
            <TeardownPoster project={project} state="exploded" className={POSTER_FADE_CLASS} />
            <button type="button" data-site-control="explore-3d" className={EXPLORE_CONTROL_CLASS}>
              <CubeIcon />
              <span data-site-control-label="">Explore in 3D</span>
            </button>
          </div>
          <div data-site-drawer-slot="" className="contents" />
        </div>
        <div
          data-site-rail=""
          className="relative z-20 h-[6.875rem] shrink-0 border-t border-line/40 bg-bg md:h-15"
        >
          <style>{RAIL_STATIC_CSS}</style>
          <p
            data-site-rail-static=""
            className="flex h-full items-start px-4 py-5 font-mono text-xs text-muted md:items-center md:py-0"
          >
            {`${layers.length} layers`}
          </p>
        </div>
      </div>
      <noscript>
        <style>{NOSCRIPT_CSS}</style>
        <ProjectOutline project={project} className="mx-auto mt-6 max-w-6xl px-5 sm:px-8" />
      </noscript>
    </div>
  );
}
