import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, test } from 'vitest';

import { collectSourceFiles, formatHits, lineOf, snippetAt, type Hit } from './source-scan';

const WEB_ROOT = fileURLToPath(new URL('..', import.meta.url));
const SEO_ROOT = fileURLToPath(new URL('../seo/', import.meta.url));
const XPLODER_SRC = fileURLToPath(new URL('../../../packages/xploder/src/', import.meta.url));
const ENGINE_EXPLODE = fileURLToPath(
  new URL('../../../packages/xploder/src/engine/explode.ts', import.meta.url),
);
const SLABS = fileURLToPath(
  new URL('../../../packages/xploder/src/react/scene/Slabs.tsx', import.meta.url),
);
const PLAYGROUND = fileURLToPath(
  new URL('../app/dev/engine/engine-playground.tsx', import.meta.url),
);
const S05_SOURCE_FILES = [
  'interaction/pick.ts',
  'interaction/pointer.ts',
  'interaction/focus.ts',
  'interaction/tour.ts',
  'interaction/emphasis.ts',
  'react/scene/Emphasis.tsx',
  'react/scene/PickBridge.tsx',
  'react/overlay/TourCaption.tsx',
  'react/useTourClock.ts',
  'react/usePointerPick.ts',
].map((path) => fileURLToPath(new URL(`../../../packages/xploder/src/${path}`, import.meta.url)));
const S06_SOURCE_FILES = [
  'look/tokens.ts',
  'look/fills.ts',
  'look/product.ts',
  'overlay/project.ts',
  'overlay/parts.ts',
  'overlay/dimension.ts',
  'overlay/place.ts',
  'overlay/trace.ts',
  'overlay/timing.ts',
  'overlay/model.ts',
  'overlay/titleBlock.ts',
  'react/scene/blueprintMaterial.ts',
  'react/scene/OverlayProjector.tsx',
  'react/overlay/BlueprintOverlay.tsx',
  'react/overlay/CircuitTrace.tsx',
].map((path) => fileURLToPath(new URL(`../../../packages/xploder/src/${path}`, import.meta.url)));
const S07_SOURCE_FILES = [
  'panel/state.ts',
  'panel/place.ts',
  'panel/tourClick.ts',
  'panel/content.ts',
  'panel/look.ts',
  'panel/motion.ts',
  'react/panel/PanelLayer.tsx',
  'react/panel/DetailPanel.tsx',
  'react/panel/CaseStudyPanel.tsx',
  'react/panel/TechChips.tsx',
  'react/panel/useSlabClick.ts',
  'react/panel/useViewerPanels.ts',
  'react/panel/pickAt.ts',
  'react/panel/executeTourCommand.ts',
  'lettering/look.ts',
  'lettering/faces.ts',
  'lettering/place.ts',
  'lettering/model.ts',
  'lettering/column.ts',
  'lettering/layers.ts',
  'react/lettering/PartLettering.tsx',
].map((path) => fileURLToPath(new URL(`../../../packages/xploder/src/${path}`, import.meta.url)));
const S10_SOURCE_FILES = [
  'app/(site)/layout.tsx',
  'app/(site)/page.tsx',
  'app/(site)/projects/[slug]/page.tsx',
  'app/(site)/projects/page.tsx',
  'app/not-found.tsx',
  'components/about-strip.tsx',
  'components/hero/hero-classes.ts',
  'components/hero/hero-live.tsx',
  'components/hero/hero-stage.tsx',
  'components/icons.tsx',
  'components/interaction-gate.ts',
  'components/nav-projects-link.tsx',
  'components/connections.tsx',
  'components/project-card.tsx',
  'components/project-outline.tsx',
  'components/site-footer.tsx',
  'components/site-nav.tsx',
  'components/skip-link.tsx',
  'components/teardown-poster.tsx',
  'components/tech-chip-list.tsx',
  'components/viewer/live-viewer.tsx',
  'components/workbench/workbench-client.tsx',
  'components/workbench/workbench-icons.tsx',
  'components/workbench/workbench-rail.tsx',
  'components/workbench/workbench-drawer.tsx',
  'components/workbench/workbench-loader.tsx',
  'components/workbench/workbench.tsx',
  'components/workbench/layers-panel.tsx',
  'components/workbench/tour-model.ts',
  'components/workbench/tour-panel.tsx',
  'content/poster.ts',
  'content/projects/index.ts',
  'content/projects/connections.ts',
  'content/projects/relationships.ts',
  'content/projects/jev-toolkit.relationships.ts',
  'content/projects/websocket-inspector.relationships.ts',
  'content/projects/websocket-inspector.source.ts',
  'content/projects/websocket-inspector.ts',
  'content/projects/jev-toolkit.source.ts',
  'content/projects/jev-toolkit.ts',
  'content/site-copy.ts',
  'content/site.source.ts',
  'content/site.ts',
  'content/tech-registry.ts',
  'scripts/convert-content.ts',
].map((path) => fileURLToPath(new URL(`../${path}`, import.meta.url)));
const S08_SOURCE_FILES = [
  'a11y/announce.ts',
  'a11y/contrast.ts',
  'a11y/look.ts',
  'a11y/navigator.ts',
  'a11y/reveal.ts',
  'react/a11y/ComponentNavigator.tsx',
  'react/a11y/CanvasBoundary.tsx',
  'react/a11y/LiveRegion.tsx',
  'react/a11y/usePanelFocus.ts',
  'react/a11y/webgl.ts',
  'react/lettering/faceNames.ts',
].map((path) => fileURLToPath(new URL(`../../../packages/xploder/src/${path}`, import.meta.url)));

const RULES = [
  ['hex-color', /(?<![\w&])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/g],
  ['hex-number', /\b0x[0-9a-fA-F]{6}\b/g],
  ['css-color-fn', /\b(?:rgba?|hsla?)\(/g],
  ['named-three-color', /new\s+Color\(\s*['"][a-zA-Z]+['"]/g],
] as const satisfies readonly (readonly [string, RegExp])[];

type ColorLiteralRule = (typeof RULES)[number][0];

function scanText(text: string, file: string): Hit[] {
  const hits: Hit[] = [];

  for (const [rule, pattern] of RULES) {
    for (const match of text.matchAll(pattern)) {
      if (match.index === undefined) continue;

      hits.push({
        file,
        line: lineOf(text, match.index),
        rule,
        snippet: snippetAt(text, match.index),
      });
    }
  }

  return hits.sort((left, right) => left.line - right.line || left.rule.localeCompare(right.rule));
}

function scanFiles(files: readonly string[]): Hit[] {
  return files.flatMap((file) => scanText(readFileSync(file, 'utf8'), file));
}

function expectNoHits(hits: readonly Hit[]): void {
  expect(hits, formatHits(hits)).toEqual([]);
}

const BAD_SAMPLES = {
  'hex-color': "const color = '#ff0000';",
  'hex-number': 'const color = 0xff0000;',
  'css-color-fn': "const color = 'rgb(0 0 0)';",
  'named-three-color': "const color = new Color('red');",
} satisfies Record<ColorLiteralRule, string>;

describe('color-literal scanner', () => {
  test('apps/web and xploder source outside theme/ contain no color literals', () => {
    const hits = [
      ...scanFiles([
        ...new Set([...collectSourceFiles(WEB_ROOT), ...collectSourceFiles(SEO_ROOT)]),
      ]),
      ...scanFiles(collectSourceFiles(XPLODER_SRC, { exclude: ['theme/'] })),
    ];

    expectNoHits(hits);
  });

  test('scanner roots include engine sources', () => {
    const sourceFiles = collectSourceFiles(XPLODER_SRC, { exclude: ['theme/'] });

    expect(sourceFiles).toContain(ENGINE_EXPLODE);
    expect(sourceFiles).toContain(SLABS);
    expect(sourceFiles).toEqual(expect.arrayContaining(S05_SOURCE_FILES));
    expect(sourceFiles).toEqual(expect.arrayContaining(S06_SOURCE_FILES));
    expect(sourceFiles).toEqual(expect.arrayContaining(S07_SOURCE_FILES));
    expect(sourceFiles).toEqual(expect.arrayContaining(S08_SOURCE_FILES));
    expect(collectSourceFiles(WEB_ROOT).length).toBeGreaterThan(0);
    expect(collectSourceFiles(WEB_ROOT)).toEqual(expect.arrayContaining(S10_SOURCE_FILES));
    expect(collectSourceFiles(SEO_ROOT).length).toBeGreaterThan(0);
  });

  test.skipIf(!existsSync(PLAYGROUND))('scanner root includes the engine playground', () => {
    expect(collectSourceFiles(WEB_ROOT)).toContain(PLAYGROUND);
  });

  for (const rule of Object.keys(BAD_SAMPLES) as ColorLiteralRule[]) {
    test(`${rule} catches its negative control`, () => {
      const hits = scanText(BAD_SAMPLES[rule], `fixture-${rule}.ts`);

      expect(
        hits.map((hit) => hit.rule),
        formatHits(hits),
      ).toContain(rule);
    });
  }

  test.each(["href='#main'", 'palette.line', 'var(--bp-line)', 'issue #12'])(
    'accepts non-color references: %s',
    (sample) => {
      expectNoHits(scanText(sample, 'good-sample.ts'));
    },
  );
});
