'use client';

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';

import { getProject } from '../../content/projects';
import { SITE_REGISTRY } from '../../content/tech-registry';
import { LIVE_CLASS } from '../hero/hero-classes';
import { dropTabStopInsideCanvas, ProjectOutline } from '../project-outline';
import { LiveViewer, useLiveViewer, useViewerPanels } from '../viewer/live-viewer';
import { LayersPanel } from './layers-panel';
import {
  buildLayerModels,
  buildTourFlows,
  EMPTY_CONTEXT,
  findTourFlow,
  jumpSequence,
  layerOfComponent,
  railPosition,
  type DrawerContext,
  type ExploreMode,
} from './tour-model';
import { TourPanel } from './tour-panel';
import { WorkbenchDrawer } from './workbench-drawer';
import { WorkbenchRail } from './workbench-rail';

export interface WorkbenchPortalTargets {
  readonly stage: HTMLElement | null;
  readonly rail: HTMLElement | null;
  readonly drawer: HTMLElement | null;
}

// xploder's layer tags (callout columns) and face lettering, read through their DOM observables.
const LAYER_TAG_SELECTOR = '[data-xploder-label^="layer:"],[data-xploder-lettering-layer-label]';

function layerIdOfTag(tag: Element): string | null {
  const callout = tag.getAttribute('data-xploder-label');

  return callout === null
    ? tag.getAttribute('data-xploder-lettering-layer-label')
    : callout.slice('layer:'.length);
}

export interface WorkbenchClientProps {
  readonly slug: string;
  readonly targets: WorkbenchPortalTargets;
}

export function WorkbenchClient({ slug, targets }: WorkbenchClientProps) {
  const project = getProject(slug);

  if (project === undefined) {
    throw new Error(`Unknown project slug "${slug}".`);
  }

  const viewer = useLiveViewer({ initial: 'exploded', project });
  const panels = useViewerPanels();
  const tourFlows = useMemo(() => buildTourFlows(project), [project]);
  const layers = useMemo(() => buildLayerModels(project), [project]);
  const rootRef = useRef<HTMLDivElement>(null);
  const [liveState, setLiveState] = useState<'loading' | 'revealed'>('loading');
  const [exploreMode, setExploreMode] = useState<ExploreMode>('layers');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerContext, setDrawerContext] = useState<DrawerContext>(EMPTY_CONTEXT);
  // A part opens the drawer while xploder moves focus into its own panel, so remember the part.
  const [openedByPart, setOpenedByPart] = useState<string | null>(null);
  const drawerId = useId();
  const drawerTriggerRef = useRef<HTMLButtonElement>(null);
  // Where focus goes when the drawer closes: whatever opened it (rail button, part, Play).
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const reveal = useCallback(() => setLiveState('revealed'), []);

  useLayoutEffect(() => {
    targets.rail?.setAttribute('data-site-rail-live', '');
  }, [targets.rail]);

  useLayoutEffect(() => {
    targets.stage?.toggleAttribute('data-site-drawer-open', drawerOpen);
  }, [drawerOpen, targets.stage]);

  useEffect(() => {
    if (rootRef.current?.querySelector('[data-xploder-webgl="unavailable"]') === null) return;

    const frame = window.requestAnimationFrame(() => setLiveState('revealed'));

    return () => window.cancelAnimationFrame(frame);
  }, []);

  const jumpToStep = useCallback(
    (stepIndex: number) => {
      if (viewer.target === 'imploded') viewer.actions.explode();

      const resume = viewer.tour.status === 'playing';

      for (const action of jumpSequence(stepIndex, resume)) {
        viewer.actions[action]();
      }
    },
    [viewer.actions, viewer.target, viewer.tour.status],
  );

  const restartTour = useCallback(() => jumpToStep(0), [jumpToStep]);

  const openDrawer = useCallback(() => {
    setOpenedByPart(null);
    setDrawerOpen(true);
  }, []);

  const toggleDrawer = useCallback(() => {
    if (drawerOpen) {
      returnFocusRef.current = null;
      setDrawerOpen(false);
    } else {
      openDrawer();
    }
  }, [drawerOpen, openDrawer]);

  const closeDrawer = useCallback(() => {
    const target = returnFocusRef.current;

    setDrawerOpen(false);
    returnFocusRef.current = null;
    (target?.isConnected === true ? target : drawerTriggerRef.current)?.focus();
  }, []);

  // Opening never moves focus, so whatever holds it right after the open is what opened it;
  // a part's opener is that part's proxy button.
  useLayoutEffect(() => {
    if (!drawerOpen || returnFocusRef.current !== null) return;

    const proxy =
      openedByPart === null
        ? null
        : rootRef.current?.querySelector<HTMLElement>(
            `[data-xploder-proxy="${CSS.escape(openedByPart)}"]`,
          );
    const active = proxy ?? document.activeElement;

    if (
      active instanceof HTMLElement &&
      active !== document.body &&
      targets.drawer?.contains(active) !== true
    ) {
      returnFocusRef.current = active;
    }
  }, [drawerOpen, openedByPart, targets.drawer]);

  const previewLayer = useCallback(
    (layerId: string) => setDrawerContext({ layerId, partId: null }),
    [],
  );

  // B3 triggers 1 and 3, derived during render from viewer state (no effect, no timer):
  // a component click (or keyboard open) opens the drawer on that part's layer, and the drawer
  // opens whenever the tour starts or resumes. xploder's own detail panel keeps the component
  // detail (C2 ruling: context drawer).
  const detailId = panels.state.kind === 'detail' ? panels.state.componentId : null;
  const playing = viewer.tour.status === 'playing';
  const [seen, setSeen] = useState({ detailId, playing });

  if (seen.detailId !== detailId || seen.playing !== playing) {
    setSeen({ detailId, playing });

    if (detailId !== null && detailId !== seen.detailId) {
      setDrawerContext({
        layerId: layerOfComponent(layers, detailId)?.id ?? null,
        partId: detailId,
      });
      if (!drawerOpen) setOpenedByPart(detailId);
      setDrawerOpen(true);
    }

    if (playing && !seen.playing && !drawerOpen) {
      setOpenedByPart(null);
      setDrawerOpen(true);
    }
  }

  // B3 trigger 2: hovering a layer tag in the 3D view opens the drawer on that layer.
  useEffect(() => {
    const root = rootRef.current;

    if (root === null) return;

    const onPointerOver = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !(event.target instanceof Element)) return;

      const tag = event.target.closest(LAYER_TAG_SELECTOR);
      const layerId = tag === null ? null : layerIdOfTag(tag);

      if (layerId === null) return;
      if (!layers.some((layer) => layer.id === layerId)) return;

      setDrawerContext((current) =>
        current.layerId === layerId && current.partId === null
          ? current
          : { layerId, partId: null },
      );
      openDrawer();
    };

    root.addEventListener('pointerover', onPointerOver);

    return () => root.removeEventListener('pointerover', onPointerOver);
  }, [layers, openDrawer]);

  const onDrawerKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (event.key !== 'Escape' || !drawerOpen) return;

      event.stopPropagation();
      closeDrawer();
    },
    [closeDrawer, drawerOpen],
  );

  const changeExploreMode = useCallback(
    (next: ExploreMode) => {
      if (next === exploreMode) return;

      if (next === 'flows') {
        if (viewer.target === 'imploded') viewer.actions.explode();
        viewer.actions.releaseFocus();
      } else {
        viewer.actions.stop();
      }

      setExploreMode(next);
    },
    [exploreMode, viewer.actions, viewer.target],
  );

  // The rail's step controls work from Layers too: they switch to Flows first, like Play.
  const previousStep = useCallback(() => {
    if (exploreMode === 'layers') changeExploreMode('flows');
    jumpToStep(Math.max(0, viewer.tour.step - 1));
  }, [changeExploreMode, exploreMode, jumpToStep, viewer.tour.step]);

  const nextStep = useCallback(() => {
    if (exploreMode === 'layers') changeExploreMode('flows');
    jumpToStep(Math.min(Math.max(0, viewer.tour.step + 1), viewer.tour.total - 1));
  }, [changeExploreMode, exploreMode, jumpToStep, viewer.tour.step, viewer.tour.total]);

  const togglePlayback = useCallback(() => {
    if (exploreMode === 'layers') changeExploreMode('flows');

    if (viewer.tour.status === 'playing') viewer.actions.pauseTour();
    else viewer.actions.play();
  }, [changeExploreMode, exploreMode, viewer.actions, viewer.tour.status]);

  const toggleTarget = useCallback(() => {
    if (exploreMode === 'flows') return;

    if (viewer.target === 'imploded') {
      viewer.actions.explode();
      return;
    }

    if (viewer.tour.status === 'playing') viewer.actions.pauseTour();
    viewer.actions.implode();
  }, [exploreMode, viewer.actions, viewer.target, viewer.tour.status]);

  const ariaLabel = `${project.meta.name} architecture view`;
  const liveViewer = useMemo(
    () => (
      <LiveViewer
        project={project}
        viewer={viewer}
        initial="exploded"
        panels={panels}
        registry={SITE_REGISTRY}
        fallback={
          <ProjectOutline
            project={project}
            message="WebGL is unavailable for this teardown."
            className="h-full overflow-y-auto p-4 sm:p-6"
            ref={dropTabStopInsideCanvas}
          />
        }
        onFirstFrame={reveal}
        className="h-full w-full"
        aria-label={ariaLabel}
      />
    ),
    [ariaLabel, panels, project, reveal, viewer],
  );

  const tourFlow = findTourFlow(tourFlows, viewer.tour.flowId);
  const position = useMemo(
    () =>
      railPosition({
        mode: exploreMode,
        layers,
        focusedLayerId: viewer.focus.layerId,
        context: drawerContext,
        flow: tourFlow,
        status: viewer.tour.status,
        step: viewer.tour.step,
      }),
    [
      drawerContext,
      exploreMode,
      layers,
      tourFlow,
      viewer.focus.layerId,
      viewer.tour.status,
      viewer.tour.step,
    ],
  );
  const railPortal = useMemo(
    () =>
      targets.rail === null
        ? null
        : createPortal(
            <WorkbenchRail
              position={position}
              drawerOpen={drawerOpen}
              drawerId={drawerId}
              drawerTriggerRef={drawerTriggerRef}
              onToggleDrawer={toggleDrawer}
              onDrawerKeyDown={onDrawerKeyDown}
              mode={exploreMode}
              onModeChange={changeExploreMode}
              status={viewer.tour.status}
              step={viewer.tour.step}
              total={tourFlow?.steps.length ?? 0}
              canPlay={tourFlows.length > 0}
              onPrevious={previousStep}
              onTogglePlayback={togglePlayback}
              onNext={nextStep}
              can={viewer.can}
              onRotateLeft={viewer.actions.rotateLeft}
              onRotateRight={viewer.actions.rotateRight}
              onZoomOut={viewer.actions.zoomOut}
              onZoomReset={viewer.actions.zoomReset}
              onZoomIn={viewer.actions.zoomIn}
              caseStudyOpen={panels.state.kind === 'caseStudy'}
              caseStudyControlsId={panels.ids.caseStudy}
              onToggleCaseStudy={panels.actions.toggleCaseStudy}
              target={viewer.target}
              onToggle={toggleTarget}
            />,
            targets.rail,
          ),
    [
      changeExploreMode,
      drawerId,
      drawerOpen,
      exploreMode,
      nextStep,
      onDrawerKeyDown,
      panels.actions.toggleCaseStudy,
      panels.ids.caseStudy,
      panels.state.kind,
      position,
      previousStep,
      targets.rail,
      toggleDrawer,
      togglePlayback,
      toggleTarget,
      tourFlow?.steps.length,
      tourFlows.length,
      viewer.actions.rotateLeft,
      viewer.actions.rotateRight,
      viewer.actions.zoomIn,
      viewer.actions.zoomOut,
      viewer.actions.zoomReset,
      viewer.can,
      viewer.target,
      viewer.tour.status,
      viewer.tour.step,
    ],
  );
  const drawerPortal = useMemo(
    () =>
      targets.drawer === null
        ? null
        : createPortal(
            <WorkbenchDrawer
              id={drawerId}
              open={drawerOpen}
              title={exploreMode === 'layers' ? 'Layers' : 'Flows'}
              onClose={closeDrawer}
              onKeyDown={onDrawerKeyDown}
            >
              {exploreMode === 'layers' ? (
                <LayersPanel
                  layers={layers}
                  focusedLayerId={viewer.focus.layerId}
                  shownLayerId={viewer.focus.layerId ?? drawerContext.layerId}
                  activePartId={drawerContext.partId}
                  onToggleLayer={viewer.actions.toggleFocus}
                  onPreviewLayer={previewLayer}
                />
              ) : (
                <TourPanel
                  flows={tourFlows}
                  flowId={viewer.tour.flowId}
                  status={viewer.tour.status}
                  step={viewer.tour.step}
                  onSelectFlow={viewer.actions.selectFlow}
                  onRestart={restartTour}
                  onJump={jumpToStep}
                  onHighlight={viewer.actions.highlight}
                />
              )}
            </WorkbenchDrawer>,
            targets.drawer,
          ),
    [
      closeDrawer,
      drawerContext,
      drawerId,
      drawerOpen,
      exploreMode,
      jumpToStep,
      layers,
      onDrawerKeyDown,
      previewLayer,
      restartTour,
      targets.drawer,
      tourFlows,
      viewer.actions.highlight,
      viewer.actions.selectFlow,
      viewer.actions.toggleFocus,
      viewer.focus.layerId,
      viewer.tour.flowId,
      viewer.tour.status,
      viewer.tour.step,
    ],
  );

  return (
    <>
      <div
        ref={rootRef}
        data-site-workbench-slot=""
        data-site-live=""
        data-site-live-state={liveState}
        className={LIVE_CLASS}
        inert={liveState !== 'revealed'}
      >
        {liveViewer}
      </div>
      {railPortal}
      {drawerPortal}
    </>
  );
}
