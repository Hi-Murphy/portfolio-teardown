# S21 project page — review-gate evidence (Item A + B1 + B2)

Gate state: **Item A done; B1 + B2 built; B3–B5 not polished.** Waiting on Murphy's direction call.
Measured on a local static export (`pnpm build`, served by `pnpm serve:out`), Chromium (Playwright,
SwiftShader GL), 2026-11-28.

## Files

| File | What |
|---|---|
| `G1-screenshot-{1440,768,390}-{light,dark}.png` | live stage, drawer closed |
| `G1-screenshot-…-drawer.png` | drawer open (Layers) |
| `G1-screenshot-…-tour-drawer.png` | tour played ~3.5 s then paused, drawer open (Flows) |
| `G1-screenshot-base-…png` | the current (pre-S21) layout at the same sizes, for comparison |
| `G1-log-gate-probe.json` | `../gate-probe.mjs`: stage fit, contrast, rail count, targets, tab order, Escape, CLS |
| `A-log-link-audit.md` | `../link-audit.mjs`: every `<a>` on the five exported routes |

Reproduce: `node .specify/features/project-page/shots.mjs . <url> <dir> <prefix> --live [--tour] [--drawer]`,
`node .specify/features/project-page/gate-probe.mjs . <url>`, `node .specify/features/project-page/link-audit.mjs apps/web/out`.

## AC status at the gate

| AC | Status | Evidence |
|---|---|---|
| AC1 links | **Met** | 26 external `<a>` on 5 routes, all `_blank` + `noopener noreferrer` + hidden "(opens in a new tab)"; 47 internal + 6 `mailto:` have neither (`A-log-link-audit.md`, `LINK-AUDIT-OK`). One helper: `components/external-link.tsx`; a source guard fails on any other data-driven `<a>`. CI runs `test/external-links.test.tsx` after the build. |
| AC2 stage first | **Met (B1)** | Stage bottom 719/900, 806/1024, 663/844 px, top = top bar bottom (89). Lowest title contrast on the scrim: light 7.7:1, dark 7.6:1 (tagline/meta); title 14.4 / 13.1. |
| AC3 one rail | **Met (B2)** | 1 rail, 0 old clusters (`data-site-dock`/`-tour`/`-transport`), 13 rail buttons, 0 under 44×44, all 6 runs. |
| AC4 drawer | Partial | Closed by default; opens from the rail; Escape closes; focus returns to the trigger. Not yet: open on component click, layer-chip hover, auto during a tour (B3). |
| AC5 tour position | Partial | Rail reads `3/8 · Bench core › Target` from the viewer's tour state (no timer). One-frame match across a full loop not yet measured (B4). |
| AC6 gates | Not run | Lighthouse / axe / weight / draw calls / eager / seals run after B3–B5. Unit tests: web 414, xploder 727, perf 315 pass; `packages/` untouched. CLS before 3D = 0 in all 6 runs. |
| AC7 nothing else moves | **Needs a ruling** | See C1. |

## Rail control order (DOM = Tab order)

1. Position / details toggle (`drawer`)
2. Layers, Flows (`mode-layers`, `mode-flows`; `aria-pressed`)
3. Previous step, Play/Pause, Next step (`tour-prev`, `tour-play`, `tour-next`)
4. Rotate left, Rotate right
5. Zoom out, Reset zoom, Zoom in
6. Case study
7. Implode / Explode, the rightmost icon (`toggle`)

Disabled controls are skipped by Tab; the probe's tab walk at rest is
`drawer → mode-layers → mode-flows → tour-play → rotate-left → rotate-right → zoom-in → case-study → toggle`.

## Drawer focus behaviour

The position button is a disclosure (`aria-expanded`, `aria-controls`). Opening it leaves focus on the
button. Escape, pressed on the button or anywhere inside the drawer, closes it and focuses the
button. The × close button does the same. The drawer is a labelled `<aside>` with `hidden` when closed.

## Design calls made (refinements; none changes an AC)

- **R1 Title placement.** Below 1024 px the title sits in a band at the top of the stage. From 1024 px
  it sits in a 22 rem left column beside the canvas. In a first try it floated over the canvas, and at
  1440 the meta line hit the "1 HARNESS SURFACE" label, which xploder places without knowing the title is there.
- **R2 Drawer pushes.** The drawer takes its width (md+) or 40 % height (mobile) from the canvas rather than
  covering it, so it cannot hide a callout (AC4). The canvas re-fits.
- **R3 Meta in the overlay, links in the top bar.** B1 text puts meta in the overlay. The sketch's
  "2026 · Solo engineer" would need cutting the role string (a content edit), so the full meta stays
  in the overlay and the top bar holds ← All projects + Source.
- **R4 Restart in the drawer.** The rail has ⏮ ⏵ ⏭ as sketched (previous, play, next). Restart sits
  in the drawer beside the step list, so it is still keyboard-operable.
- **R5 Play from Layers** switches to Flows and starts the tour (before this, Play only existed inside Flows).
- **R6 Mode switch** is a two-button `aria-pressed` group (it was a tablist). Its panels now live in a
  drawer that may be closed.
- **R7 Rail before 3D** shows the static "N layers" text. The controls appear when 3D loads (the
  dock behaved the same before).

## Open items for Murphy

- **C1 (AC7 conflict).** Two parts:
  - All three project pages share one template. "A second project layout" is out of scope, so the
    other two pages cannot stay byte-identical.
  - The redesign adds and removes Tailwind classes, which renames the one shared stylesheet. That
    changes the `<link>` in `/` and `/projects`.

  Measured with the fixed build id: `/` and `/projects` differ only in the Item A anchors and the
  stylesheet name. Proposed reading: "byte-identical except Item A link attributes and the shared
  stylesheet name; the three project pages share the new template."
- **C2 (B3 overlap with xploder).** Clicking a component opens xploder's own in-canvas detail panel,
  which shows name, summary and Source. The site drawer would show the same thing. Hiding xploder's
  panel needs a `packages/xploder` change, so per the brief this is a stop-and-report. Options:
  - (a) the drawer shows layer/flow context and leaves component detail to xploder's panel;
  - (b) open an xploder change for a "no built-in panel" option.
- **C3 (B5 mobile).** At 390×844 the 40 % sheet plus the title band leaves about 200 px of canvas,
  and xploder's in-canvas tour caption then covers the model (`G1-screenshot-390-*-tour-drawer.png`).
  B5 plan: hide the title band while the sheet is open, and add the drag handle.
