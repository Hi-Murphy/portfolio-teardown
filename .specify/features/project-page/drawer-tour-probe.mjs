// S21 B3/B4 probe. AC4: drawer closed by default; opens on the rail button, a part (component
// click/keyboard), a layer-tag hover (pointer viewports) and tour start; Escape closes it and focus
// returns to the opener; the drawer never intersects the canvas (so never the active callout).
// AC5: every animation frame across a full tour, the rail's `n/T` equals xploder's caption
// "Step n of T"; reports the longest mismatch run in frames.
// usage: node drawer-tour-probe.mjs <repo> <baseUrl> [path]
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const [, , repoArg, baseUrlArg, path = '/projects/jev-toolkit'] = process.argv;
if (!repoArg || !baseUrlArg) {
  console.error('usage: node drawer-tour-probe.mjs <repo> <baseUrl> [path]');
  process.exit(2);
}
const require = createRequire(resolve(repoArg, 'tools/perf/package.json'));
const { chromium } = require('playwright');
const VIEWPORTS = [
  { name: '1440x900', width: 1440, height: 900, mobile: false },
  { name: '768x1024', width: 768, height: 1024, mobile: true },
  { name: '390x844', width: 390, height: 844, mobile: true },
];
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const results = [];
let failed = false;

const state = (page) =>
  page.evaluate(() => {
    const rect = (el) => {
      if (el === null || el.hidden) return null;
      const r = el.getBoundingClientRect();
      return { l: r.left, t: r.top, r: r.right, b: r.bottom };
    };
    const hit = (a, b) => a !== null && b !== null && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
    const drawer = rect(document.querySelector('[data-site-drawer]'));
    const canvas = rect(document.querySelector('[data-xploder-canvas-viewport]'));
    const active = document.querySelector('[data-site-layer-part][aria-current]')?.getAttribute('data-site-layer-part') ?? null;
    const callout = active === null ? null : rect(document.querySelector(`[data-xploder-label="part:${active}"]`));
    return {
      open: drawer !== null,
      focus: document.activeElement?.getAttribute('data-site-control') ?? document.activeElement?.getAttribute('data-xploder-proxy') ?? document.activeElement?.tagName,
      active,
      drawerHitsCanvas: hit(drawer, canvas),
      drawerHitsCallout: hit(drawer, callout),
      calloutSeen: callout !== null,
    };
  });

for (const scheme of ['light', 'dark']) {
  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.mobile,
      hasTouch: vp.mobile,
      colorScheme: scheme,
    });
    const page = await context.newPage();
    await page.goto(`${baseUrlArg.replace(/\/$/, '')}${path}`, { waitUntil: 'load' });
    await page.click('[data-site-control="explore-3d"]');
    await page.waitForSelector('[data-site-live-state="revealed"]', { timeout: 30000 });
    await page.waitForTimeout(1200);
    const row = { scheme, viewport: vp.name, checks: {} };
    const check = (name, ok, detail) => {
      row.checks[name] = { ok, ...(detail === undefined ? {} : { detail }) };
      if (!ok) row.fail = true;
    };

    check('closed by default', !(await state(page)).open);

    // Trigger: the rail button; Escape on the button closes and keeps focus there.
    await page.focus('[data-site-control="drawer"]');
    await page.keyboard.press('Enter');
    let s = await state(page);
    check('rail button opens', s.open && !s.drawerHitsCanvas, s);
    await page.focus('[data-site-control="drawer-close"]');
    await page.keyboard.press('Escape');
    s = await state(page);
    check('Escape -> focus rail button', !s.open && s.focus === 'drawer', s);

    // Trigger: a part (keyboard open through its xploder proxy).
    const partId = await page.locator('[data-xploder-proxy]').nth(5).getAttribute('data-xploder-proxy');
    await page.locator('[data-xploder-proxy]').nth(5).focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(900);
    s = await state(page);
    check('part opens on its layer, callout not covered', s.open && s.active === partId && !s.drawerHitsCanvas && !s.drawerHitsCallout, s);
    await page.focus('[data-site-control="drawer-close"]');
    await page.keyboard.press('Escape');
    s = await state(page);
    check('Escape -> focus the part', !s.open && s.focus === partId, s);
    await page.keyboard.press('Escape'); // close xploder's own panel too
    await page.waitForTimeout(300);

    // Trigger: layer-tag hover (pointer devices only).
    if (!vp.mobile) {
      await page.mouse.move(2, 2);
      await page.locator('[data-xploder-label^="layer:"]').nth(2).hover();
      await page.waitForTimeout(400);
      s = await state(page);
      check('layer-tag hover opens', s.open && !s.drawerHitsCanvas, s);
      await page.click('[data-site-control="drawer-close"]');
    }

    // Trigger: the tour; then AC5 sampling across the whole flow.
    await page.click('[data-site-control="tour-play"]');
    await page.waitForTimeout(200);
    s = await state(page);
    check('tour start opens', s.open && !s.drawerHitsCanvas, s);
    const sample = await page.evaluate(
      () =>
        new Promise((done) => {
          const frames = [];
          const started = performance.now();
          const tick = () => {
            const rail = document.querySelector('[data-site-rail-position]')?.textContent ?? '';
            const caption = document.querySelector('[data-xploder-caption]')?.textContent ?? '';
            const r = /(\d+)\/(\d+)/.exec(rail);
            const c = /Step (\d+) of (\d+)/.exec(caption);
            const play = document.querySelector('[data-site-control="tour-play"]')?.getAttribute('aria-pressed');
            frames.push({ rail: r === null ? null : `${r[1]}/${r[2]}`, caption: c === null ? null : `${c[1]}/${c[2]}`, playing: play === 'true' });
            if ((play !== 'true' && frames.length > 30) || performance.now() - started > 60000) done(frames);
            else requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }),
    );
    let run = 0;
    let longest = 0;
    let mismatches = 0;
    const steps = new Set();
    for (const frame of sample.filter((f) => f.playing && f.caption !== null)) {
      steps.add(frame.caption);
      if (frame.rail === frame.caption) run = 0;
      else {
        mismatches += 1;
        run += 1;
        longest = Math.max(longest, run);
      }
    }
    const total = Number(sample.find((f) => f.caption !== null)?.caption.split('/')[1] ?? 0);
    check('AC5 rail matches the tour clock within one frame', longest <= 1 && steps.size === total && total > 0, {
      frames: sample.length,
      steps: steps.size,
      total,
      mismatchFrames: mismatches,
      longestMismatchRun: longest,
    });

    if (row.fail) failed = true;
    results.push(row);
    await context.close();
  }
}
await browser.close();
console.log(JSON.stringify({ path, results }, null, 1));
process.exit(failed ? 6 : 0);
