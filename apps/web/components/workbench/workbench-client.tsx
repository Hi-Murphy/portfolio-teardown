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
  findTourFlow,
  jumpSequence,
  railPosition,
  type ExploreMode,
} from './tour-model';
import { TourPanel } from './tour-panel';
import { WorkbenchDrawer } from './workbench-drawer';
import { WorkbenchRail } from './workbench-rail';

export interface WorkbenchPortalTargets {
  readonly rail: HTMLElement | null;
  readonly drawer: HTMLElement | null;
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
  const drawerId = useId();
  const drawerTriggerRef = useRef<HTMLButtonElement>(null);
  const reveal = useCallback(() => setLiveState('revealed'), []);

  useLayoutEffect(() => {
    targets.rail?.setAttribute('data-site-rail-live', '');
  }, [targets.rail]);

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

  const previousStep = useCallback(() => {
    jumpToStep(Math.max(0, viewer.tour.step - 1));
  }, [jumpToStep, viewer.tour.step]);

  const nextStep = useCallback(() => {
    jumpToStep(Math.min(Math.max(0, viewer.tour.step + 1), viewer.tour.total - 1));
  }, [jumpToStep, viewer.tour.step, viewer.tour.total]);

  const restartTour = useCallback(() => jumpToStep(0), [jumpToStep]);

  const toggleDrawer = useCallback(() => setDrawerOpen((open) => !open), []);

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
    drawerTriggerRef.current?.focus();
  }, []);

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
        flow: tourFlow,
        status: viewer.tour.status,
        step: viewer.tour.step,
      }),
    [exploreMode, layers, tourFlow, viewer.focus.layerId, viewer.tour.status, viewer.tour.step],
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
                  onToggleLayer={viewer.actions.toggleFocus}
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
      drawerId,
      drawerOpen,
      exploreMode,
      jumpToStep,
      layers,
      onDrawerKeyDown,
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
