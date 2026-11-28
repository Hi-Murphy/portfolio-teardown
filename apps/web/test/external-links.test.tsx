import { existsSync, readFileSync } from 'node:fs';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test } from 'vitest';

import {
  ExternalLink,
  NEW_TAB_HINT,
  NEW_TAB_REL,
  isExternalHref,
} from '../components/external-link';
import { collectSourceFiles } from './source-scan';

const WEB_ROOT = fileURLToPath(new URL('../', import.meta.url));
const OUT_ROOT = fileURLToPath(new URL('../out/', import.meta.url));
const SCAN_ROOTS = [
  fileURLToPath(new URL('../app/', import.meta.url)),
  fileURLToPath(new URL('../components/', import.meta.url)),
];
// Dev-only fixture routes are never exported (fixture-exclusion.test.ts).
const SCAN_EXCLUDE = ['app/dev/', 'app/fixtures/'];
const HELPER_FILE = 'components/external-link.tsx';
const RAW_ANCHOR = /<a(?=[\s>])([^>]*)>/g;
const HREF_ATTRIBUTE = /\bhref=(?:"([^"]*)"|'([^']*)'|\{([^}]*)\})/;
const ROUTE_FILES = [
  'index.html',
  'projects.html',
  'projects/agent-fleet.html',
  'projects/jev-toolkit.html',
  'projects/websocket-inspector.html',
] as const;

interface ExportedAnchor {
  readonly route: string;
  readonly href: string;
  readonly target: string | null;
  readonly rel: string | null;
  readonly body: string;
}

function attribute(tag: string, name: string): string | null {
  const match = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);

  return match?.[1] ?? null;
}

function decode(value: string): string {
  return value.replace(/&amp;/g, '&');
}

/** Visible `<a>` elements of one exported page (the RSC payload copy is not markup). */
function exportedAnchors(route: string, html: string): ExportedAnchor[] {
  const markup = html.replace(/<script[\s\S]*?<\/script>/g, '');
  const anchors: ExportedAnchor[] = [];
  const pattern = /<a\s([^>]*)>([\s\S]*?)<\/a>/g;

  for (const match of markup.matchAll(pattern)) {
    const tag = ` ${match[1] ?? ''}`;
    const href = attribute(tag, 'href');

    if (href === null) continue;

    anchors.push({
      route,
      href: decode(href),
      target: attribute(tag, 'target'),
      rel: attribute(tag, 'rel'),
      body: match[2] ?? '',
    });
  }

  return anchors;
}

function crossOrigin(href: string, siteOrigin: string): boolean {
  if (!/^https?:\/\//i.test(href)) return false;

  return new URL(href).origin !== siteOrigin;
}

describe('ExternalLink (S21 Item A)', () => {
  test('a cross-origin URL opens a new tab with noopener noreferrer and a hidden hint', () => {
    const html = renderToStaticMarkup(
      <ExternalLink href="https://example.com/a" className="x">
        Source
      </ExternalLink>,
    );

    expect(html).toBe(
      `<a href="https://example.com/a" target="_blank" rel="${NEW_TAB_REL}" class="x">Source<span class="sr-only"> ${NEW_TAB_HINT}</span></a>`,
    );
    expect(html).not.toContain('aria-label');
  });

  test('mailto and rooted paths stay plain same-tab links', () => {
    for (const href of ['mailto:someone@example.com', '/projects', '#main']) {
      const html = renderToStaticMarkup(<ExternalLink href={href}>Link</ExternalLink>);

      expect(html).toBe(`<a href="${href}">Link</a>`);
      expect(isExternalHref(href)).toBe(false);
    }
  });

  test('no app or component renders a data-driven <a> outside the shared helper', () => {
    const offenders: string[] = [];

    for (const file of SCAN_ROOTS.flatMap((root) => collectSourceFiles(root))) {
      const path = relative(WEB_ROOT, file);

      if (path === HELPER_FILE || SCAN_EXCLUDE.some((prefix) => path.startsWith(prefix))) continue;

      for (const match of readFileSync(file, 'utf8').matchAll(RAW_ANCHOR)) {
        const href = HREF_ATTRIBUTE.exec(match[1] ?? '');
        const literal = href?.[1] ?? href?.[2];

        // In-page fragment links (skip link, back to top) are the only raw anchors allowed.
        if (literal?.startsWith('#') === true) continue;

        offenders.push(`${path}: <a${(match[1] ?? '').trim().slice(0, 60)}>`);
      }
    }

    expect(offenders).toEqual([]);
  });

  test.skipIf(!existsSync(OUT_ROOT))(
    'every exported cross-origin <a> on the five routes opens a new tab; no internal one does',
    () => {
      const sitemap = readFileSync(`${OUT_ROOT}sitemap.xml`, 'utf8');

      expect([...sitemap.matchAll(/<loc>/g)]).toHaveLength(ROUTE_FILES.length);

      const audit = ROUTE_FILES.flatMap((route) => {
        const html = readFileSync(`${OUT_ROOT}${route}`, 'utf8');
        const canonical = /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1];

        expect(canonical, `${route} canonical`).toBeDefined();

        const siteOrigin = new URL(canonical ?? '').origin;

        return exportedAnchors(route, html).map((anchor) => ({
          ...anchor,
          external: crossOrigin(anchor.href, siteOrigin),
        }));
      });
      const external = audit.filter((anchor) => anchor.external);
      const internal = audit.filter((anchor) => !anchor.external);

      expect(external.length).toBeGreaterThan(0);
      expect(internal.length).toBeGreaterThan(0);

      for (const anchor of external) {
        const where = `${anchor.route} ${anchor.href}`;

        expect(anchor.target, where).toBe('_blank');
        expect(anchor.rel, where).toBe(NEW_TAB_REL);
        expect(anchor.body, where).toContain(`<span class="sr-only"> ${NEW_TAB_HINT}</span>`);
      }

      for (const anchor of internal) {
        const where = `${anchor.route} ${anchor.href}`;

        expect(anchor.target, where).toBeNull();
        expect(anchor.rel, where).toBeNull();
      }
    },
  );
});
