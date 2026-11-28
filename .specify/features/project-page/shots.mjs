// S21 gate screenshots: project page at 1440x900, 768x1024, 390x844 in both palettes.
// usage: node shots.mjs <repo> <baseUrl> <outDir> <prefix> [--live] [--tour] [--drawer] [--path /projects/jev-toolkit]
// --tour plays the tour ~3.5 s then pauses, so the rail shows a step position.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const args = process.argv.slice(2);
const [repoArg, baseUrlArg, outArg, prefix = 'shot'] = args;
if (!repoArg || !baseUrlArg || !outArg) {
  console.error('usage: node shots.mjs <repo> <baseUrl> <outDir> <prefix> [--live] [--drawer] [--path p]');
  process.exit(2);
}
const live = args.includes('--live');
const drawer = args.includes('--drawer');
const tour = args.includes('--tour');
const pathIndex = args.indexOf('--path');
const path = pathIndex === -1 ? '/projects/jev-toolkit' : args[pathIndex + 1];
const require = createRequire(resolve(repoArg, 'tools/perf/package.json'));
const { chromium } = require('playwright');
const baseUrl = baseUrlArg.replace(/\/$/, '');
mkdirSync(outArg, { recursive: true });

const VIEWPORTS = [
  { name: '1440', width: 1440, height: 900, mobile: false },
  { name: '768', width: 768, height: 1024, mobile: true },
  { name: '390', width: 390, height: 844, mobile: true },
];
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const report = [];

for (const scheme of ['light', 'dark']) {
  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.mobile,
      hasTouch: vp.mobile,
      deviceScaleFactor: vp.mobile ? 2 : 1,
      colorScheme: scheme,
    });
    const page = await context.newPage();
    await page.goto(`${baseUrl}${path}`, { waitUntil: 'load' });
    await page.waitForTimeout(800);
    if (live) {
      await page.click('[data-site-control="explore-3d"]');
      await page.waitForSelector('[data-site-live-state="revealed"]', { timeout: 30000 });
      await page.waitForTimeout(2500);
    }
    if (tour) {
      await page.click('[data-site-control="tour-play"]');
      await page.waitForTimeout(3500);
      await page.click('[data-site-control="tour-play"]');
      await page.waitForTimeout(600);
    }
    if (drawer) {
      const opener = await page.$('[data-site-drawer-trigger]');
      if (opener !== null) {
        await opener.click();
        await page.waitForTimeout(1200);
      }
    }
    const geometry = await page.evaluate(() => {
      const box = (sel) => {
        const el = document.querySelector(sel);
        if (el === null) return null;
        const r = el.getBoundingClientRect();
        return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), height: Math.round(r.height) };
      };
      return {
        viewport: { w: window.innerWidth, h: window.innerHeight },
        stage: box('[data-site-stage]'),
        rail: box('[data-site-rail]'),
        title: box('h1'),
        drawer: box('[data-site-drawer]'),
      };
    });
    const file = `${prefix}-${vp.name}-${scheme}${tour ? '-tour' : ''}${drawer ? '-drawer' : ''}.png`;
    await page.screenshot({ path: resolve(outArg, file) });
    report.push({ file, scheme, ...vp, ...geometry });
    await context.close();
  }
}
await browser.close();
console.log(JSON.stringify(report, null, 1));
