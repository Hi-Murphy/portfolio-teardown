# S21 — Project page redesign + external links — WORK ORDER

**branch:** `task/s21-project-page` · **author:** Merlin (project layer) · **for:** orchestrator (Opus 5.5 / orca) · **date:** 2026-11-18 · **freeze:** v1
**Scope:** two items only. Item B is a **redesign with a review gate** — build it, put it behind a preview, stop.

## Item A — external links open in a new tab (mechanical)

Every `http(s)` link to another origin — nav, footer, project cards, panel "Source", connections strip, JSON-LD is exempt — gets `target="_blank"` and `rel="noopener noreferrer"`.

- Internal routes (`/`, `/projects/...`) unchanged, same tab.
- `mailto:` unchanged (it opens a mail client; a blank tab is wrong there).
- Accessibility: each external link must announce the behaviour — either visible text "(opens in a new tab)" when it fits, or a visually-hidden span. No `aria-label` that replaces the link text.
- One shared component or helper, used everywhere. No per-link copying.
- Test: walk the exported HTML for all five routes, assert every cross-origin `<a>` has both attributes and every internal `<a>` has neither.

## Item B — redesign the project page ("one stage, one rail")

### What is wrong now (grounded, not taste)
1. The page opens with a large title block; the exploded view — the entire idea — starts below the fold at 844 px, so a first-time visitor sees text about a 3D thing they cannot see.
2. Two control clusters (dock under the canvas + panel with Layers/Flows and playback) put **action below the effect**: you press, then look up.
3. There is no persistent "where am I" indicator during a tour; step state lives in text only.
4. The side panel is outside the canvas, so on mobile it stacks and pushes the stage down.
5. Ten controls in two groups with no visual hierarchy — Layers/Flows (mode), playback (5 buttons), view (rotate/zoom/reset), plus Explore and Collapse.

### Target layout

```
┌───────────────────────────────────────────────────────────────┐
│  ← All projects                     2026 · Solo engineer      │  thin top bar
├───────────────────────────────────────────────────────────────┤
│ JEV Benchmark                                                 │  title overlay
│ Measuring what an AI reads before it codes.                   │  on the stage
│                                                               │
│                  [ exploded 3-D stage ]           ┌─────────┐ │
│                                                   │ detail  │ │  drawer,
│                                                   │ drawer  │ │  closed by default
│                                                               │
├───────────────────────────────────────────────────────────────┤
│ ◀ 4/20 · Bench core › Judge    [Layers|Flows]  ⏮ ⏵ ⏭   ⟳ ⌕ ⤢│  one rail
└───────────────────────────────────────────────────────────────┘
```

**B1 — stage first.** Title, tagline and meta become an overlay on the canvas (top-left, on a scrim). The stage takes **~70 vh on desktop**, full-bleed width, and is the first thing painted after the nav. The poster still paints first for LCP; the "Explore in 3D" control stays centred on the poster.

**B2 — one rail.** Merge dock + playback + mode switch into a single bar pinned to the bottom edge of the stage: step indicator → mode segmented control → playback → view controls. **Collapse** stays as the rightmost icon. No second cluster anywhere.

**B3 — detail drawer.** The panel becomes a drawer anchored to the stage's right edge (desktop) / bottom sheet (mobile), **closed by default**, opening on component click, on hover of a layer chip, and automatically during a tour. It shows the active component's name, summary and source link. Escape closes it; focus returns to the trigger.

**B4 — tour shows position.** During playback the rail's left slot reads `step / total · layer › component`, updating with the tour clock, not with a polling interval.

**B5 — mobile.** Stage 100 vw × 68 vh, rail pinned to the bottom, drawer as a 40 %-height sheet with a drag handle. Nothing stacks above the stage except the top bar.

**B6 — what must not change.** The poster-first paint, the interaction gate, keyboard operation of every control (including the tour), 44×44 targets, the label system's placement and the S16 sweep result, `xploder` internals (S2–S8 untouched), all content strings, and the two-draw-call budget.

### Explicitly out of scope
New engine behaviour, new motion, content edits, a different palette, a second project layout. If a change needs `packages/xploder`, stop and report.

## Acceptance
- **AC1** Item A: all external links open in a new tab with `rel="noopener noreferrer"`; internal and `mailto:` unchanged; the screen-reader hint exists; the HTML-walk test passes on all five routes.
- **AC2** Stage first: at 1440×900 and 390×844 the exploded stage is fully visible within the first viewport after the top bar, with title/tagline readable on the scrim in both palettes (contrast measured, not eyeballed).
- **AC3** One rail: a single control bar per viewport; no second control cluster in the DOM; every control keyboard reachable in a documented order; targets ≥ 44×44.
- **AC4** Drawer: closed by default, opens on the three triggers, Escape closes it, focus returns to the trigger, and it never covers the active component's callout (checked at 1440/768/390).
- **AC5** Tour position: the rail's step indicator matches the active step within one frame across a full loop; no polling timer.
- **AC6** Gates: Lighthouse ≥ 95/95 on all five routes, CLS 0, axe 0/0, weight < 3 MB, 2 draw calls, eager home hero intact, S2–S8 empty, redaction scan green.
- **AC7** Nothing else moves: `/`, `/projects`, the other two project pages byte-identical in their own files except the Item A link attributes; sitemap still 5 `<loc>`; OG hashes unchanged.

## Review gate (mandatory)
Build B1 + B2 first, then **STOP** and post screenshots at 1440×900, 768×1024 and 390×844, both palettes, with the drawer open and closed. Murphy approves the direction before B3–B5 are polished. If the direction is rejected, revert to the current layout and report — do not iterate blindly.

## Report back with
The AC table, the five-route HTML link audit, the rail control order, the drawer focus behaviour, and the screenshots for the gate.
