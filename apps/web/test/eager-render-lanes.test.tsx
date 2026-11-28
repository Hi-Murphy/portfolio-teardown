// @vitest-environment jsdom

import { act, Profiler } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  liveRenders: { count: 0 },
  railRenders: { count: 0 },
  drawerRenders: { count: 0 },
  reveal: { current: null as (() => void) | null },
  onModeChange: { current: null as ((mode: 'layers' | 'flows') => void) | null },
  viewer: {
    target: 'exploded',
    can: { zoomIn: true, zoomOut: true, zoomReset: true },
    focus: { layerId: null, suspended: false },
    tour: {
      flows: [],
      flowId: null,
      status: 'idle',
      step: 0,
      total: 0,
      showFlowSelector: false,
    },
    actions: {
      explode: vi.fn(),
      implode: vi.fn(),
      rotateLeft: vi.fn(),
      rotateRight: vi.fn(),
      zoomIn: vi.fn(),
      zoomOut: vi.fn(),
      zoomReset: vi.fn(),
      highlight: vi.fn(),
      toggleFocus: vi.fn(),
      releaseFocus: vi.fn(),
      selectFlow: vi.fn(),
      play: vi.fn(),
      pause: vi.fn(),
      stop: vi.fn(),
      step: vi.fn(),
    },
  },
  panels: {
    state: { kind: 'closed' },
    actions: { toggleCaseStudy: vi.fn() },
    ids: { caseStudy: 'case-study-test', detail: 'detail-test' },
  },
}));

vi.mock('../components/viewer/live-viewer', () => ({
  LiveViewer: ({ onFirstFrame }: { readonly onFirstFrame?: () => void }) => {
    mocks.liveRenders.count += 1;
    mocks.reveal.current = onFirstFrame ?? null;
    return <div data-testid="live-viewer" />;
  },
  useLiveViewer: () => mocks.viewer,
  useViewerPanels: () => mocks.panels,
}));

vi.mock('../components/workbench/workbench-rail', () => ({
  WorkbenchRail: ({
    mode,
    onModeChange,
  }: {
    readonly mode: 'layers' | 'flows';
    readonly onModeChange: (mode: 'layers' | 'flows') => void;
  }) => {
    mocks.railRenders.count += 1;
    mocks.onModeChange.current = onModeChange;
    return <div data-testid="workbench-rail" data-mode={mode} />;
  },
}));

vi.mock('../components/workbench/workbench-drawer', () => ({
  WorkbenchDrawer: ({ title }: { readonly title: string }) => {
    mocks.drawerRenders.count += 1;
    return <div data-testid="workbench-drawer" data-title={title} />;
  },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type WorkbenchClientComponent =
  (typeof import('../components/workbench/workbench-client'))['WorkbenchClient'];

let WorkbenchClient: WorkbenchClientComponent;
let root: Root | null = null;
let container: HTMLDivElement | null = null;
let workbench: HTMLDivElement | null = null;
let rail: HTMLElement | null = null;
let commits = 0;

function required<T>(value: T | null): T {
  if (value === null) throw new Error('required element was not rendered');
  return value;
}

async function renderWorkbench(): Promise<void> {
  workbench = document.createElement('div');
  workbench.dataset.siteWorkbench = '';
  workbench.innerHTML = '<div data-site-rail=""></div><div data-site-drawer-slot=""></div>';
  document.body.append(workbench);
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  rail = required(workbench.querySelector<HTMLElement>('[data-site-rail]'));

  const targets = {
    stage: workbench,
    rail,
    drawer: required(workbench.querySelector<HTMLElement>('[data-site-drawer-slot]')),
  };

  await act(async () => {
    root?.render(
      <Profiler
        id="workbench"
        onRender={() => {
          commits += 1;
        }}
      >
        <WorkbenchClient slug="websocket-inspector" targets={targets} />
      </Profiler>,
    );
  });
}

beforeEach(async () => {
  mocks.liveRenders.count = 0;
  mocks.railRenders.count = 0;
  mocks.drawerRenders.count = 0;
  mocks.reveal.current = null;
  mocks.onModeChange.current = null;
  commits = 0;

  ({ WorkbenchClient } = await import('../components/workbench/workbench-client'));
});

afterEach(async () => {
  await act(async () => root?.unmount());
  root = null;
  container?.remove();
  container = null;
  workbench?.remove();
  workbench = null;
  rail = null;
});

describe('eager render lanes', () => {
  test('reveal and portals do not re-render the live tree', async () => {
    await renderWorkbench();

    expect(commits).toBe(1);
    expect(mocks.liveRenders.count).toBe(1);
    expect(mocks.railRenders.count).toBe(1);
    expect(mocks.drawerRenders.count).toBe(1);
    expect(rail?.hasAttribute('data-site-rail-live')).toBe(true);

    await act(async () => mocks.reveal.current?.());

    expect(commits).toBe(2);
    expect(mocks.liveRenders.count).toBe(1);
    expect(mocks.railRenders.count).toBe(1);
    expect(mocks.drawerRenders.count).toBe(1);
  });

  test('a mode change still re-renders the rail and the drawer', async () => {
    await renderWorkbench();
    await act(async () => mocks.reveal.current?.());

    await act(async () => mocks.onModeChange.current?.('flows'));

    expect(mocks.railRenders.count).toBe(2);
    expect(mocks.drawerRenders.count).toBe(2);
    expect(rail?.querySelector('[data-testid="workbench-rail"]')?.getAttribute('data-mode')).toBe(
      'flows',
    );
  });
});
