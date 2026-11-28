// S21 Item A: list every <a> on the five exported routes with its target/rel and new-tab hint.
// usage: node link-audit.mjs <outDir>
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const out = process.argv[2];
if (!out) {
  console.error('usage: node link-audit.mjs <outDir>');
  process.exit(2);
}
const ROUTES = ['index.html', 'projects.html', 'projects/agent-fleet.html', 'projects/jev-toolkit.html', 'projects/websocket-inspector.html'];
const attr = (tag, name) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? null;
let bad = 0;
const lines = ['| route | href | kind | target | rel | hint | ok |', '|---|---|---|---|---|---|---|'];
for (const route of ROUTES) {
  const html = readFileSync(join(out, route), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
  const origin = new URL(/<link rel="canonical" href="([^"]+)"/.exec(html)[1]).origin;
  for (const m of html.matchAll(/<a\s([^>]*)>([\s\S]*?)<\/a>/g)) {
    const tag = ` ${m[1]}`;
    const href = (attr(tag, 'href') ?? '').replace(/&amp;/g, '&');
    const external = /^https?:\/\//i.test(href) && new URL(href).origin !== origin;
    const kind = external ? 'external' : href.startsWith('mailto:') ? 'mailto' : 'internal';
    const target = attr(tag, 'target');
    const rel = attr(tag, 'rel');
    const hint = m[2].includes('(opens in a new tab)');
    const ok = external
      ? target === '_blank' && rel === 'noopener noreferrer' && hint
      : target === null && rel === null && !hint;
    if (!ok) bad += 1;
    // Strip the query/path of external URLs to their origin + path only (no secrets either way).
    lines.push(`| /${route.replace(/\.html$/, '').replace(/^index$/, '')} | ${href} | ${kind} | ${target ?? '—'} | ${rel ?? '—'} | ${hint ? 'yes' : 'no'} | ${ok ? 'yes' : 'NO'} |`);
  }
}
console.log(lines.join('\n'));
console.log(`\n${bad === 0 ? 'LINK-AUDIT-OK' : `LINK-AUDIT-FAIL ${bad}`}`);
process.exit(bad === 0 ? 0 : 6);
