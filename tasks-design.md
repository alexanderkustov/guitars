# Design & UX review tasks

Actionable backlog from the senior designer's review of **Guitar Collection — 3D Studio Showcase**.

> **Guiding principle:** The experience must work before it can be impressive. Fix the fallback, surface the product, and make interactions discoverable so the first visit builds trust instead of leading with an error state, hidden features, and missing context.

## Quick checklist

### P0 — Critical (resilience & loading)
- [ ] [DES-01 — Static visual fallback poster & progressive 3D loading](#des-01--static-visual-fallback-poster--progressive-3d-loading)
- [ ] [DES-02 — Loading states, progressive placeholder & layout stability](#des-02--loading-states-progressive-placeholder--layout-stability)

### P1 — High (context, hierarchy & discoverability)
- [ ] [DES-03 — First impression, collection context & provenance](#des-03--first-impression-collection-context--provenance)
- [x] [DES-04 — Visible H1 product title & main-stage typographic hierarchy](#des-04--visible-h1-product-title--main-stage-typographic-hierarchy)
- [ ] [DES-05 — Discoverable hotspots, interaction hints & keyboard shortcuts](#des-05--discoverable-hotspots-interaction-hints--keyboard-shortcuts)
- [x] [DES-06 — Header control hierarchy & catalog discovery](#des-06--header-control-hierarchy--catalog-discovery)

### P2 — Medium (navigation, specs, accessibility & SEO)
- [x] [DES-07 — Swatch rail finish labels & thumbnail clarity](#des-07--swatch-rail-finish-labels--thumbnail-clarity)
- [x] [DES-08 — Surface key specs on stage & strengthen screen-reader equivalence](#des-08--surface-key-specs-on-stage--strengthen-screen-reader-equivalence)
- [ ] [DES-09 — Resolve `noindex` policy & public/private framing](#des-09--resolve-noindex-policy--publicprivate-framing)

### P3 — Mobile & verification
- [ ] [DES-10 — Mobile touch hints, dock ergonomics & device testing](#des-10--mobile-touch-hints-dock-ergonomics--device-testing)

---

## P0 — Critical

### DES-01 — Static visual fallback poster & progressive 3D loading
**Priority:** P0 | **Review section:** §2 (The "Preview Unavailable" Problem Is a Trust Killer)

**Problem:** The persistent *"Preview unavailable. You can still browse the collection."* text notice breaks the site's core promise on first visit. A text notice and a "Retry 3D" button are band-aids rather than a first-class visual experience.

- [ ] Ensure a high-quality static poster image / pre-rendered still exists for every guitar in the collection (including the initial Music Man JP7 view) and renders immediately on first paint.
- [ ] Load the interactive 3D viewer progressively behind the static poster, transitioning smoothly once ready.
- [ ] Treat the static poster as a first-class fallback whenever WebGL fails, a GPU is blocklisted, or 3D loading times out — rather than replacing the stage with a text error.
- [ ] Keep any retry control unobtrusive alongside the visible instrument image instead of leading with an error message.

**Done when:** Every visitor immediately sees a sharp static image of the selected guitar even with WebGL disabled or blocked, and the 3D scene enhances it progressively when supported.

---

### DES-02 — Loading states, progressive placeholder & layout stability
**Priority:** P0 | **Review section:** §3 (Loading States & Perceived Performance)

**Problem:** The stage jumps abruptly from a blank canvas to either a rendered guitar or an error. Sighted users get no visual loading feedback matching the canvas container's `aria-busy` state, and arrival causes a jarring shift.

- [ ] Add a skeleton loading state or low-resolution progressive poster while each 3D model is downloading and initializing.
- [ ] Provide clear, understated visual loading feedback for sighted users synchronized with `aria-busy` on the stage container.
- [ ] Reserve consistent framing and dimensions between placeholder/poster and rendered 3D stage to prevent layout shift on load.

**Done when:** Initial load and guitar transitions show immediate visual progress with zero blank-canvas jump or layout shift.

---

## P1 — High

### DES-03 — First impression, collection context & provenance
**Priority:** P1 | **Review sections:** §1 (First Impression & Value Proposition), §9 (Content & Credibility)

**Problem:** Within the first few seconds, visitors cannot tell what the site is, who it is for, whether instruments are for sale, or why these 16 guitars are showcased (owned collection vs. renders).

- [ ] Add a concise one-line subtitle / context statement visible on the main stage explaining what the site is and its purpose (e.g., *"A personal 3D archive of 16 rare guitars"* or *"Explore the collection — not for sale"*).
- [ ] Add brief collection provenance / story copy (why these 16 guitars, whether owned by the creator, and how the 3D models relate to them) to build credibility without cluttering the stage.

**Done when:** A first-time visitor understands within seconds what the showcase is, who it is for, and that it is an archival/portfolio showcase rather than a store.

---

### DES-04 — Visible H1 product title & main-stage typographic hierarchy
**Priority:** P1 | **Review section:** §6 (Visual Hierarchy & Typography)

**Problem:** The typographic scale is compressed and the instrument `<h1>` (*"Music Man JP7 · Mystic Dream"*) is `sr-only`, leaving sighted users without a clear product focal point while visual weight scatters across small header buttons and the bottom dock.

- [x] Promote the active instrument name from `sr-only` to a visible, prominent `<h1>` on the main stage.
- [x] Establish a clear, scannable typographic hierarchy around the dark + yellow (`#ffdb53`) theme:
  1. Product name (largest, most prominent)
  2. Glanceable key specs (compact secondary row)
  3. Statement of purpose / primary action
- [x] Rebalance spacing and visual weight so the center stage feels intentionally anchored in both 3D and static-poster states.

**Done when:** Sighted and assistive-tech users both encounter a clear, prominent `<h1>` product title that anchors the main stage.

---

### DES-05 — Discoverable hotspots, interaction hints & keyboard shortcuts
**Priority:** P1 | **Review section:** §5 (Interaction Design: The Hotspots Are Invisible)

**Problem:** `#hotspots`, the hotspots toggle, and the `"Drag to rotate"` hint are all hidden by default until 3D is ready, making component inspection invisible on arrival. Keyboard shortcuts (`H` for hotspots, `I` for lighting, `G` for catalog) are undiscoverable on the main stage.

- [ ] Make the Hotspots toggle visible by default (clearly communicating availability/state rather than hiding the control completely).
- [ ] Show a visible, one-time or dismissible interaction hint on the main stage (e.g., *"Drag to rotate · Click hotspots to inspect components"*).
- [ ] Surface main-stage keyboard shortcuts (`H` hotspots, `I` lighting, `G` catalog, arrow keys) via a compact hint or dedicated shortcuts popover/panel, matching the catalog overlay footer pattern.

**Done when:** First-time visitors immediately see that the guitar can be rotated, components can be inspected via hotspots, and keyboard shortcuts exist.

---

### DES-06 — Header control hierarchy & catalog discovery
**Priority:** P1 | **Review section:** §4 (Navigation & Discovery: The Catalog Is Buried)

**Problem:** On initial load, `"Browse all"` is visually demoted to an outlined button while neighboring controls (Hotspots, lighting cycle) remain hidden/inert, producing an unclear visual hierarchy for the primary discovery path.

- [x] Elevate `"Browse all"` visually so collection discovery reads clearly as a primary action in the header.
- [x] Avoid rendering inert/invisible gaps in the header on initial load — give header controls a consistent, intentional layout whether 3D is loading, active, or in fallback mode.

**Done when:** The top header presents an unambiguous visual hierarchy on first paint with `"Browse all"` immediately recognizable as the main catalog entry point.

---

## P2 — Medium

### DES-07 — Swatch rail finish labels & thumbnail clarity
**Priority:** P2 | **Review section:** §4 (Navigation & Discovery: The Catalog Is Buried)

**Problem:** The bottom dock's 16 color gradients are abstract and do not predict specific guitar finishes (e.g., a purple gradient does not communicate *"Mystic Dream"*), because finish names are exposed only via `aria-label`.

- [x] Display the instrument/finish name visually on hover and keyboard focus for every swatch in the rail (tooltip or inline readout).
- [x] Evaluate pairing swatches with miniature guitar thumbnails (or subtle finish previews) so instruments are recognizable at a glance.

**Done when:** Hovering or focusing any swatch reveals its exact finish/guitar name, and users can distinguish all 16 instruments without guessing from abstract gradients alone.

---

### DES-08 — Surface key specs on stage & strengthen screen-reader equivalence
**Priority:** P2 | **Review sections:** §6 (Visual Hierarchy), §7 (Accessibility & Semantics), §9 (Content & Credibility)

**Problem:** Well-structured specs live behind a `"Specifications"` button that isn't visible initially. Screen-reader users hear the `aria-live` `<h1>` title, but receive no instrument description, key specs, or component summary by default because hotspots are hidden.

- [x] Surface 3–4 key specs (e.g., body wood, pickups, scale length, bridge/fret count) directly in the main stage caption in a compact, glanceable format.
- [x] Keep the `"Specifications"` button visibly accessible on the main stage for opening the full specification dialog.
- [x] Provide an equivalent default screen-reader experience: expose a concise instrument summary, key specs, and clear navigation path to the catalog and component info even when 3D/hotspots are inactive.

**Done when:** Key specs are immediately readable on the main stage for both sighted and screen-reader users, with full specifications one click away.

---

### DES-09 — Resolve `noindex` policy & public/private framing
**Priority:** P2 | **Review section:** §7 (Accessibility & Semantics)

**Problem:** `noindex` meta tags currently prevent search discovery and weaken shareability without clarifying whether the showcase is intentionally private.

- [ ] Decide whether the deployed site is intended to be a public showcase/portfolio or a private demo.
- [ ] **If public:** Remove `noindex` meta tags and confirm social/SEO metadata is clean and privacy-safe (no serial numbers, valuations, or owner notes).
- [ ] **If private:** Retain `noindex` and add a subtle visible indicator (e.g., *"Private demo"*) so visitors understand the status.

**Done when:** Indexing directives and visible site framing are explicitly aligned.

---

## P3 — Mobile & verification

### DES-10 — Mobile touch hints, dock ergonomics & device testing
**Priority:** P3 | **Review section:** §8 (Mobile Experience: Unverified but High-Risk)

**Problem:** The bottom swatch dock risks colliding with mobile OS/browser home indicators and offering undersized tap targets for 16 swatches. Touch gestures aren't hinted, and mid-range Android WebGL behavior plus catalog search keyboard scrolling remain unverified.

- [ ] Add a touch-specific interaction hint on touch-capable devices (e.g., *"Drag to rotate · Pinch to zoom"*).
- [ ] Audit bottom dock safe-area padding (`env(safe-area-inset-bottom)`) so it never collides with the browser/OS home indicator.
- [ ] Ensure swatch rail controls meet comfortable mobile touch-target sizes (e.g., horizontal scroll / larger hit areas) without crowding.
- [ ] Test 3D loading, performance, and static-poster fallback on mid-range/low-end mobile devices (including Android).
- [ ] Test the catalog overlay on mobile viewports when the virtual keyboard opens in the search input to confirm smooth scrolling and unobstructed results.

**Done when:** Mobile users have clear touch cues, comfortable tap targets clear of OS bars, working catalog search scrolling with the virtual keyboard, and verified graceful performance/fallback on lower-end phones.
