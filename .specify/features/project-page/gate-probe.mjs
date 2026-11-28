// S21 review-gate probe (B1+B2): stage-in-first-viewport, title contrast on the scrim, one rail,
// 44x44 targets, rail tab order, drawer Escape -> focus return, CLS. Both palettes, 3 viewports.
// usage: node gate-probe.mjs <repo> <baseUrl> [path]
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const [, , repoArg, baseUrlArg, path = '/projects/jev-toolkit'] = process.argv;
if (!repoArg || !baseUrlArg) {
  console.error('usage: node gate-probe.mjs <repo> <baseUrl> [path]');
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

for (const scheme of ['light', 'dark']) {
  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.mobile,
      hasTouch: vp.mobile,
      colorScheme: scheme,
    });
    const page = await context.newPage();
    await page.addInitScript(() => {
      window.__cls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__cls += entry.value;
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(`${baseUrlArg.replace(/\/$/, '')}${path}`, { waitUntil: 'load' });
    await page.waitForTimeout(800);
    const clsBeforeLive = await page.evaluate(() => window.__cls);
    await page.click('[data-site-control="explore-3d"]');
    await page.waitForSelector('[data-site-live-state="revealed"]', { timeout: 30000 });
    await page.waitForTimeout(1500);

    const facts = await page.evaluate(() => {
      const parse = (value) => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const context = canvas.getContext('2d');
        context.fillStyle = value;
        context.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
        return { r, g, b, a: a / 255 };
      };
      const over = (top, bottom) => ({
        r: top.r * top.a + bottom.r * (1 - top.a),
        g: top.g * top.a + bottom.g * (1 - top.a),
        b: top.b * top.a + bottom.b * (1 - top.a),
        a: 1,
      });
      const lum = ({ r, g, b }) => {
        const c = [r, g, b].map((v) => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      };
      const ratio = (a, b) => {
        const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
        return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
      };
      const stage = document.querySelector('[data-site-stage]');
      const scrim = document.querySelector('[data-site-stage-title] > div');
      // Worst case under the scrim: the stage surface, or the page paper if the canvas shows through.
      const stageBg = parse(getComputedStyle(stage).backgroundColor);
      const paper = parse(getComputedStyle(document.documentElement).backgroundColor);
      const scrimBg = parse(getComputedStyle(scrim).backgroundColor);
      const grounds = [over(scrimBg, stageBg), over(scrimBg, paper)];
      const contrast = Object.fromEntries(
        [
          ['title', 'h1'],
          ['tagline', '[data-site-stage-title] p:nth-of-type(1)'],
          ['meta', '[data-site-stage-title] p:nth-of-type(2)'],
        ].map(([key, sel]) => {
          const el = document.querySelector(sel);
          if (el === null) return [key, null];
          const fg = parse(getComputedStyle(el).color);
          return [key, Math.min(...grounds.map((g) => ratio(fg, g)))];
        }),
      );
      const rect = stage.getBoundingClientRect();
      const bar = document.querySelector('[data-site-project-bar]').getBoundingClientRect();
      const controls = [...document.querySelectorAll('[data-site-rail] button')].map((b) => {
        const r = b.getBoundingClientRect();
        return {
          id: b.getAttribute('data-site-control'),
          w: Math.round(r.width * 10) / 10,
          h: Math.round(r.height * 10) / 10,
        };
      });
      return {
        stage: { top: Math.round(rect.top), bottom: Math.round(rect.bottom), barBottom: Math.round(bar.bottom) },
        stageFullyVisible: rect.top >= bar.bottom - 0.5 && rect.bottom <= window.innerHeight + 0.5,
        contrast,
        railCount: document.querySelectorAll('[data-site-rail-controls]').length,
        oldClusters: document.querySelectorAll('[data-site-dock],[data-site-tour],[data-site-dock-controls],[data-site-tour-transport]').length,
        smallTargets: controls.filter((c) => c.w < 44 || c.h < 44),
        controlCount: controls.length,
        drawerHiddenByDefault: document.querySelector('[data-site-drawer]')?.hidden === true,
      };
    });

    // Tab order through the rail from the drawer trigger.
    await page.focus('[data-site-control="drawer"]');
    const tabOrder = [];
    for (let i = 0; i < 20; i += 1) {
      const id = await page.evaluate(() => document.activeElement?.getAttribute('data-site-control'));
      const inRail = await page.evaluate(() => document.activeElement?.closest('[data-site-rail]') !== null);
      if (!inRail) break;
      tabOrder.push(id);
      await page.keyboard.press('Tab');
    }

    // Drawer: open from the trigger, move focus inside, Escape closes and returns focus.
    await page.focus('[data-site-control="drawer"]');
    await page.keyboard.press('Enter');
    const openedFromKeyboard = await page.evaluate(() => document.querySelector('[data-site-drawer]')?.hidden === false);
    await page.focus('[data-site-control="drawer-close"]');
    await page.keyboard.press('Escape');
    const escape = await page.evaluate(() => ({
      closed: document.querySelector('[data-site-drawer]')?.hidden === true,
      focus: document.activeElement?.getAttribute('data-site-control'),
    }));
    await page.click('[data-site-control="drawer"]');
    await page.click('[data-site-control="drawer-close"]');
    const closeButtonFocus = await page.evaluate(() => document.activeElement?.getAttribute('data-site-control'));

    const row = {
      scheme,
      viewport: vp.name,
      ...facts,
      clsBeforeLive,
      tabOrder,
      drawer: { openedFromKeyboard, escapeCloses: escape.closed, escapeFocus: escape.focus, closeButtonFocus },
    };
    const minContrast = Math.min(...Object.values(facts.contrast).filter((v) => v !== null));
    row.pass =
      facts.stageFullyVisible &&
      minContrast >= 4.5 &&
      facts.railCount === 1 &&
      facts.oldClusters === 0 &&
      facts.smallTargets.length === 0 &&
      facts.drawerHiddenByDefault &&
      openedFromKeyboard &&
      escape.closed &&
      escape.focus === 'drawer' &&
      closeButtonFocus === 'drawer' &&
      clsBeforeLive === 0;
    if (!row.pass) failed = true;
    results.push(row);
    await context.close();
  }
}
await browser.close();
console.log(JSON.stringify({ path, results }, null, 1));
process.exit(failed ? 6 : 0);
