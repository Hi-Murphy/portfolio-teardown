# S21 project page — evidence (Item A + B1–B5)

State: **all items built.**
- The review gate (B1 + B2) was approved by Murphy on 2026-11-28.
- Rulings at the gate: **C1** accept the AC7 reading; **C2** context drawer; push the branch.

All measurements are on local static exports (`pnpm build`, `pnpm serve:out`) in Chromium (Playwright, SwiftShader GL). Byte checks use the fixed build id (`cross-project/build-fixed.sh`).

## AC table

| AC | Status | Evidence |
|---|---|---|
| AC1 links | **Met** | `A-log-link-audit.md` (`LINK-AUDIT-OK`). On the five routes, 26 external `<a>` all have `target="_blank"`, `rel="noopener noreferrer"` and a visually hidden "(opens in a new tab)". 47 internal and 6 `mailto:` links have neither. One helper, `components/external-link.tsx`; a source guard rejects any other data-driven `<a>`. CI runs `test/external-links.test.tsx` after the build. The drawer's part links (client-rendered) use the same helper. xploder's panel links already complied. |
| AC2 stage first | **Met** | `G1-log-gate-probe.json`. The stage sits fully below the top bar at 1440×900, 768×1024 and 390×844 (bottom 719 / 806 / 663 px). Title contrast on the scrim is at least 13.1:1; tagline and meta at least 7.6:1 in both palettes (computed colours, not eyeballed). |
| AC3 one rail | **Met** | One `[data-site-rail-controls]`; 0 old clusters; 13 buttons, none under 44×44; documented order below. Axe is 0/0 in every state, including the new `project-drawer-tour`. |
| AC4 drawer | **Met** | `B-log-drawer-tour-probe.json`, 6 runs (3 viewports × 2 palettes). Closed by default. Opens on: the rail button; a part click or keyboard open; a layer-tag hover (pointer viewports); tour start. Escape closes it; focus returns to the opener (the rail button, or the part's proxy). The drawer never intersects the canvas, so it never covers the active part's callout (callout present in every run). |
| AC5 tour position | **Met** | Same probe: every animation frame across the full 8-step JEV tour, 6 runs, about 757 frames each. Rail `n/T` equals xploder's caption "Step n of T": 0 mismatched frames, longest run 0. The rail reads viewer state (no timer); a test bans `setInterval`/`setTimeout` in `components/workbench/`. |
| AC6 gates | **Met** (see LCP note) | Lighthouse (`runs/lighthouse-*`): performance ≥ 0.99 and accessibility 1.00 on all five routes; CLS 0 in every run. Weight (`runs/weight-*`): 0.20–0.47 MB, under 3 MB. Draw calls: 2 (site probe `draws`). Eager home hero intact (`runs/home-probe`, site probe `hero`). Axe 0 serious / 0 critical (`runs/axe-site`). Site probe: all 9 groups pass. `packages/` untouched; xploder's 727 tests (frozen-surface seals included) pass. Redaction G2: 0 unexempted. |
| AC7 nothing else moves | **Met under C1** | `AC7-log-bytes.txt`. `/` and `/projects` markup is identical to the pre-S21 export once the shared stylesheet name and the Item A link changes are normalised. Sitemap has 5 `<loc>`; all 5 OG files are hash-identical. The three project pages share the new template (C1). |

**LCP note (AC6).** Interleaved on the same machine, project routes and `/projects` sometimes simulated LCP at 2155–2414 ms instead of about 905 ms:

| Phase | Head slow runs | Base slow runs |
|---|---|---|
| Interleaved A/B | 4 of 12 | 0 of 12 |
| 32 more head runs | 0 of 32 | — |

Every run stays under the 2.5 s budget, and every median passes. In the fast runs the LCP element is page text: the Connections note on project pages, a card summary on `/projects`. No slow run was captured with its element, so the cause is not proven. CI Lighthouse on the Vercel preview is the authoritative check.

## Rail control order (DOM = Tab order)

1. Position / details toggle (`drawer`; `aria-expanded`, `aria-controls`), e.g. `3/8 · Bench core › Target`
2. Layers, Flows (`aria-pressed`)
3. Previous step, Play/Pause, Next step
4. Rotate left, Rotate right
5. Zoom out, Reset zoom, Zoom in
6. Case study
7. Implode / Explode (`toggle`), the rightmost icon

## Drawer focus behaviour

- Opening never moves focus.
- Escape, pressed on the rail button or anywhere inside the drawer, closes it. So does × or a downward drag on the phone sheet.
- Focus then returns to whatever opened the drawer:
  - the rail button;
  - the clicked part's xploder proxy button, because xploder moves focus into its own panel heading when a part opens;
  - Play.
- If the opener has gone, focus returns to the rail button.

## Design calls (refinements; none changes an AC)

- **R1** Title placement:
  - below 1024 px: a band above the canvas;
  - from 1024 px: a 22 rem column beside the canvas (an overlay hit xploder's layer labels);
  - on phones: the band steps aside, visually only, while the sheet is open.
- **R2** The drawer pushes the canvas, which re-fits. It is never an overlay.
- **R3** Meta stays in full in the title block. The top bar holds "← All projects" and the project links.
- **R4** The rail has ⏮ ⏵ ⏭. Restart moved into the drawer beside the step list.
- **R5** Play, Previous and Next in Layers switch to Flows first. Previous and Next keep their pre-S21 enable rules, so Next from idle still steps.
- **R6** Mode is a two-button `aria-pressed` group, replacing the tablist.
- **R7** Before 3D loads, the rail shows the static "N layers" text.
- **R8 (C2)** Context drawer. A part click opens the drawer on the part's layer with the part marked and its links. xploder's own panel keeps the full component detail; no package change.
- **R9** "Layer chip" hover is read as two things:
  - hovering xploder's in-canvas layer tags (`[data-xploder-label^="layer:"]`) opens the drawer;
  - hovering a chip inside the drawer previews that layer.
- **R10** The tour opens the drawer when it starts or resumes. Closing it mid-tour holds until the next start.
- **R11** The phone sheet is 40 % of the stage body, with a handle. Dragging the header down more than 30 % of the sheet's height closes it.

## Tooling changes

- `tools/perf` site probe and site axe use the rail and drawer selectors.
- Nav icon links are keyed by href, since they now use hidden text instead of `aria-label`.
- New axe state `project-drawer-tour`.

## Files

| File | What |
|---|---|
| `F-screenshot-{1440,768,390}-{light,dark}[-drawer\|-tour].png` | final build: closed, drawer open, tour (paused at step 3) with the auto-opened drawer |
| `G1-screenshot-*.png` | review-gate build (B1 + B2) and `G1-screenshot-base-*` (pre-S21) |
| `G1-log-gate-probe.json` | `../gate-probe.mjs` (AC2/AC3, Escape, CLS before 3D) |
| `B-log-drawer-tour-probe.json` | `../drawer-tour-probe.mjs` (AC4/AC5) |
| `A-log-link-audit.md` | `../link-audit.mjs` (AC1) |
| `AC7-log-bytes.txt` | `../ac7-check.mjs` (AC7 under C1) |
| `runs/` | Lighthouse, weight, axe, site-probe and home-probe outputs |
