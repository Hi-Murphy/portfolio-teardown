import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test } from 'vitest';

import { LayersPanel } from '../components/workbench/layers-panel';
import { TourPanel } from '../components/workbench/tour-panel';
import {
  buildLayerModels,
  buildTourFlows,
  findTourFlow,
  jumpSequence,
  railPosition,
  tourStepAt,
} from '../components/workbench/tour-model';
import { WorkbenchDrawer } from '../components/workbench/workbench-drawer';
import { WorkbenchRail, type WorkbenchRailProps } from '../components/workbench/workbench-rail';
import { collectSourceFiles } from './source-scan';

const WORKBENCH_ROOT = fileURLToPath(new URL('../components/workbench/', import.meta.url));

const PROJECT = {
  layers: [
    {
      id: 'ui',
      name: 'UI',
      description: 'The visible surface.',
      components: [
        { id: 'a', name: 'Alpha', summary: 'First component.' },
        {
          id: 'b',
          name: 'Beta',
          summary: 'Second component.',
          links: [{ label: 'Source', url: 'https://example.com/beta' }],
        },
      ],
    },
    {
      id: 'core',
      name: 'Core',
      description: 'The supporting parts.',
      components: [{ id: 'c', name: 'Gamma', summary: 'Third component.' }],
    },
  ],
  flows: [
    {
      id: 'main',
      label: 'Main flow',
      description: 'The primary path.',
      path: ['a', 'b', 'c'],
    },
    {
      id: 'unlabelled',
      path: ['c', 'missing'],
    },
  ],
} as const;

describe('tour model', () => {
  test('builds layer models from the project layers', () => {
    expect(buildLayerModels(PROJECT)).toEqual([
      {
        id: 'ui',
        name: 'UI',
        partCount: 2,
        description: 'The visible surface.',
        parts: [
          { id: 'a', name: 'Alpha', summary: 'First component.', links: [] },
          {
            id: 'b',
            name: 'Beta',
            summary: 'Second component.',
            links: [{ label: 'Source', url: 'https://example.com/beta' }],
          },
        ],
      },
      {
        id: 'core',
        name: 'Core',
        partCount: 1,
        description: 'The supporting parts.',
        parts: [{ id: 'c', name: 'Gamma', summary: 'Third component.', links: [] }],
      },
    ]);
  });

  test('builds steps from flows and resolves component names and summaries', () => {
    const flows = buildTourFlows(PROJECT);

    expect(flows).toEqual([
      {
        id: 'main',
        title: 'Alpha → Gamma',
        description: 'The primary path.',
        steps: [
          { index: 0, id: 'a', name: 'Alpha', summary: 'First component.' },
          { index: 1, id: 'b', name: 'Beta', summary: 'Second component.' },
          { index: 2, id: 'c', name: 'Gamma', summary: 'Third component.' },
        ],
      },
      {
        id: 'unlabelled',
        title: 'Gamma → missing',
        description: '',
        steps: [
          { index: 0, id: 'c', name: 'Gamma', summary: 'Third component.' },
          { index: 1, id: 'missing', name: 'missing', summary: '' },
        ],
      },
    ]);
  });

  test('finds the current flow and step', () => {
    const flows = buildTourFlows(PROJECT);
    const flow = findTourFlow(flows, 'main');

    expect(flow?.title).toBe('Alpha → Gamma');
    expect(findTourFlow(flows, null)).toBeUndefined();
    expect(tourStepAt(flow, 1)).toEqual({
      index: 1,
      id: 'b',
      name: 'Beta',
      summary: 'Second component.',
    });
    expect(tourStepAt(flow, 99)).toBeUndefined();
  });

  test('jump sequence stops, steps k+1 times, then resumes only when requested', () => {
    expect(jumpSequence(0, false)).toEqual(['stop', 'step']);
    expect(jumpSequence(2, false)).toEqual(['stop', 'step', 'step', 'step']);
    expect(jumpSequence(2, true)).toEqual(['stop', 'step', 'step', 'step', 'play']);
  });

  test('the rail position reads layer or step / total plus layer › component', () => {
    const layers = buildLayerModels(PROJECT);
    const flow = findTourFlow(buildTourFlows(PROJECT), 'main');
    const base = { layers, focusedLayerId: null, flow, status: 'idle', step: 0 } as const;

    expect(railPosition({ ...base, mode: 'layers' })).toEqual({ count: null, label: '2 layers' });
    expect(railPosition({ ...base, mode: 'layers', focusedLayerId: 'core' })).toEqual({
      count: '2/2',
      label: 'Core',
    });
    expect(railPosition({ ...base, mode: 'flows' })).toEqual({
      count: null,
      label: '3 steps · Alpha → Gamma',
    });
    expect(railPosition({ ...base, mode: 'flows', status: 'playing', step: 2 })).toEqual({
      count: '3/3',
      label: 'Core › Gamma',
    });
    expect(railPosition({ ...base, mode: 'flows', status: 'paused', step: 1 })).toEqual({
      count: '2/3',
      label: 'UI › Beta',
    });
  });

  test('a single flow renders the route header without a chooser', () => {
    const html = renderToStaticMarkup(
      createElement(TourPanel, {
        flows: [buildTourFlows(PROJECT)[0]!],
        flowId: 'main',
        status: 'idle',
        step: 0,
        onSelectFlow: () => undefined,
        onRestart: () => undefined,
        onJump: () => undefined,
        onHighlight: () => undefined,
      }),
    );

    expect(html).toContain('data-site-tour-flow-header');
    expect(html).toContain('Alpha → Gamma');
    expect(html).toContain('3 steps');
    expect(html).not.toContain('role="group" aria-label="Tour flow"');
    expect(html).not.toContain('Main flow');
    expect(html).not.toContain('data-site-control="tour-play"');
    expect(html).toContain('data-site-control="tour-restart"');
  });

  test('the rail is the one control cluster, in the documented keyboard order', () => {
    const html = renderToStaticMarkup(createElement(WorkbenchRail, railProps()));
    const order = [
      'drawer',
      'mode-layers',
      'mode-flows',
      'tour-prev',
      'tour-play',
      'tour-next',
      'rotate-left',
      'rotate-right',
      'zoom-out',
      'zoom-reset',
      'zoom-in',
      'case-study',
      'toggle',
    ];
    const controls = [...html.matchAll(/data-site-control="([^"]+)"/g)].map((match) => match[1]);

    expect(controls).toEqual(order);
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls="drawer-test"');
  });

  test('the play control is icon-only and reflects the tour state', () => {
    const html = renderToStaticMarkup(
      createElement(WorkbenchRail, railProps({ mode: 'flows', status: 'playing' })),
    );
    const play = html.slice(html.indexOf('data-site-control="tour-play"'));
    const playButton = play.slice(0, play.indexOf('</button>'));

    expect(html).not.toContain('data-site-control="tour-exit"');
    expect(playButton).toContain('aria-label="Pause tour"');
    expect(playButton).toContain('title="Pause tour"');
    expect(playButton).toContain('aria-pressed="true"');
    expect(playButton).not.toContain('<span');
    expect(html).toContain('Step 1 of 3');
  });

  test('the rail defaults to Layers and step controls wait for a tour', () => {
    const html = renderToStaticMarkup(createElement(WorkbenchRail, railProps()));
    const layers = html.slice(html.indexOf('data-site-control="mode-layers"'));
    const prev = html.slice(html.indexOf('data-site-control="tour-prev"'));

    expect(layers.slice(0, layers.indexOf('>'))).toContain('aria-pressed="true"');
    expect(prev.slice(0, prev.indexOf('>'))).toContain('disabled=""');
    expect(html).toContain('2 layers');
  });

  test('the drawer is closed by default and labelled by its heading', () => {
    const closed = renderToStaticMarkup(
      createElement(
        WorkbenchDrawer,
        {
          id: 'drawer-test',
          open: false,
          title: 'Layers',
          onClose: () => undefined,
          onKeyDown: () => undefined,
        },
        createElement(LayersPanel, {
          layers: buildLayerModels(PROJECT),
          focusedLayerId: null,
        }),
      ),
    );

    expect(closed).toContain('id="drawer-test"');
    expect(closed).toContain('hidden=""');
    expect(closed).toContain('aria-labelledby="drawer-test-title"');
    expect(closed).toContain('data-site-control="drawer-close"');
    expect(closed).toContain('data-site-layer-chip="ui"');
    expect(closed).toContain('Pick a layer to isolate it.');
  });

  test('without an isolated layer the rail reads the drawer context: layer › part', () => {
    const layers = buildLayerModels(PROJECT);
    const base = { mode: 'layers', layers, flow: undefined, status: 'idle', step: 0 } as const;

    expect(
      railPosition({ ...base, focusedLayerId: null, context: { layerId: 'ui', partId: 'b' } }),
    ).toEqual({ count: '1/2', label: 'UI › Beta' });
    expect(
      railPosition({ ...base, focusedLayerId: null, context: { layerId: 'core', partId: null } }),
    ).toEqual({ count: '2/2', label: 'Core' });
    expect(
      railPosition({ ...base, focusedLayerId: 'core', context: { layerId: 'ui', partId: 'b' } }),
    ).toEqual({ count: '2/2', label: 'Core' });
  });

  test('the drawer marks the clicked part and offers its links in a new tab', () => {
    const html = renderToStaticMarkup(
      createElement(LayersPanel, {
        layers: buildLayerModels(PROJECT),
        focusedLayerId: null,
        shownLayerId: 'ui',
        activePartId: 'b',
      }),
    );
    const part = html.slice(html.indexOf('data-site-layer-part="b"'));

    expect(html).toContain('The visible surface.');
    expect(part.slice(0, part.indexOf('>'))).toContain('aria-current="true"');
    expect(part).toContain('href="https://example.com/beta" target="_blank"');
    expect(html.slice(0, html.indexOf('data-site-layer-part="b"'))).not.toContain('example.com');
  });

  test('the rail position follows viewer state, never a polling timer', () => {
    const offenders = collectSourceFiles(WORKBENCH_ROOT).filter((file) =>
      /\bset(Interval|Timeout)\s*\(/.test(readFileSync(file, 'utf8')),
    );

    expect(offenders).toEqual([]);
  });

  test('Flows disables the Implode control and explains how to re-enable it', () => {
    const html = renderToStaticMarkup(createElement(WorkbenchRail, railProps({ mode: 'flows' })));
    const toggle = html.slice(html.indexOf('data-site-control="toggle"'));
    const toggleButton = toggle.slice(0, toggle.indexOf('</button>'));

    expect(toggleButton).toContain('disabled=""');
    expect(toggleButton).toContain('title="Switch to Layers to implode"');
    expect(toggleButton).toContain('aria-describedby="site-implode-hint"');
    expect(toggleButton).toContain('aria-label="Implode teardown"');
    expect(html).toContain('id="site-implode-hint"');
  });
});

function railProps(overrides: Partial<WorkbenchRailProps> = {}): WorkbenchRailProps {
  const layers = buildLayerModels(PROJECT);
  const flow = findTourFlow(buildTourFlows(PROJECT), 'main');
  const mode = overrides.mode ?? 'layers';
  const status = overrides.status ?? 'idle';

  return {
    position: railPosition({ mode, layers, focusedLayerId: null, flow, status, step: 0 }),
    drawerOpen: false,
    drawerId: 'drawer-test',
    drawerTriggerRef: null,
    onToggleDrawer: () => undefined,
    onDrawerKeyDown: () => undefined,
    mode,
    onModeChange: () => undefined,
    status,
    step: 0,
    total: 3,
    canPlay: true,
    onPrevious: () => undefined,
    onTogglePlayback: () => undefined,
    onNext: () => undefined,
    can: { zoomIn: true, zoomOut: true, zoomReset: true },
    onRotateLeft: () => undefined,
    onRotateRight: () => undefined,
    onZoomOut: () => undefined,
    onZoomReset: () => undefined,
    onZoomIn: () => undefined,
    caseStudyOpen: false,
    caseStudyControlsId: 'case-study-test',
    onToggleCaseStudy: () => undefined,
    target: 'exploded',
    onToggle: () => undefined,
    ...overrides,
  };
}
