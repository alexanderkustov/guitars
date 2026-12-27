# Guitar collection tasks

[Global requirements](#global-requirements) apply to every ticket.

- [ ] [GTR-01 — Protect private collection information](#gtr-01--protect-private-collection-information) · [PR #1 in review](https://github.com/alexanderkustov/guitars/pull/1)
- [ ] [GTR-02 — Standardise guitar specification data](#gtr-02--standardise-guitar-specification-data)
- [ ] [GTR-03 — Improve rendering performance](#gtr-03--improve-rendering-performance)
- [ ] [GTR-04 — Implement graceful rendering fallbacks](#gtr-04--implement-graceful-rendering-fallbacks)
- [ ] [GTR-05 — Redesign the main viewer interface](#gtr-05--redesign-the-main-viewer-interface)
- [x] [GTR-06 — Generate actual guitar thumbnails](#gtr-06--generate-actual-guitar-thumbnails)
- [ ] [GTR-07 — Improve the collection browser](#gtr-07--improve-the-collection-browser)
- [ ] [GTR-08 — Add cinematic camera presets](#gtr-08--add-cinematic-camera-presets)
- [ ] [GTR-09 — Introduce model-specific studio lighting](#gtr-09--introduce-model-specific-studio-lighting)
- [ ] [GTR-10 — Add fullscreen exhibition mode](#gtr-10--add-fullscreen-exhibition-mode)
- [ ] [GTR-11 — Add screenshot and wallpaper export](#gtr-11--add-screenshot-and-wallpaper-export)
- [ ] [GTR-12 — Implement side-by-side guitar comparison](#gtr-12--implement-side-by-side-guitar-comparison)
- [ ] [GTR-13 — Add interactive component hotspots](#gtr-13--add-interactive-component-hotspots)
- [ ] [GTR-14 — Build a collection overview](#gtr-14--build-a-collection-overview)
- [ ] [GTR-15 — Add guitar history and provenance](#gtr-15--add-guitar-history-and-provenance)
- [ ] [GTR-16 — Add private collection management](#gtr-16--add-private-collection-management)
- [ ] [GTR-17 — Add guitar audio demonstrations](#gtr-17--add-guitar-audio-demonstrations)
- [ ] [GTR-18 — Build an interactive virtual luthier mode](#gtr-18--build-an-interactive-virtual-luthier-mode)
- [ ] [GTR-19 — Build a blind guitar tone test](#gtr-19--build-a-blind-guitar-tone-test)
- [ ] [GTR-20 — Create a virtual guitar showroom](#gtr-20--create-a-virtual-guitar-showroom)

## Phase 1 — Technical foundations

### GTR-01 — Protect private collection information
**Priority:** P0 | **Effort:** S

- Remove serial numbers, valuations and other sensitive information from publicly served assets.
- Keep private information outside the public repository.
- Review previously committed sensitive information.

**Acceptance criteria:** Private collection information cannot be retrieved from the deployed website or its public source files.

### GTR-02 — Standardise guitar specification data
**Priority:** P0 | **Effort:** M

- Refactor `collection.js` into a consistent structured schema.
- Introduce dedicated fields for manufacturer, year, country, scale length, fret count, materials, pickups, bridge, tuning and modifications.
- Separate factory specifications from owner modifications.
- Support unknown and optional values.

**Acceptance criteria:** All 16 guitars use the same validated schema without losing existing information.

### GTR-03 — Improve rendering performance
**Priority:** P0 | **Effort:** M

- Implement adaptive rendering quality.
- Optimise shadows, reflections, antialiasing and pixel density.
- Monitor geometry, texture and GPU memory usage.
- Verify that unused models are managed efficiently.
- Preserve the existing lazy-loading architecture.

**Acceptance criteria:** Smooth navigation on modern mobile and desktop devices, with documented before-and-after performance measurements.

### GTR-04 — Implement graceful rendering fallbacks
**Priority:** P0 | **Effort:** S

- Detect unavailable WebGL and rendering failures.
- Display a static guitar render when 3D is unavailable.
- Add meaningful loading and error states.
- Respect reduced-motion preferences.

**Acceptance criteria:** The collection remains browsable when 3D rendering fails.

---

## Phase 2 — Visual and UX improvements

### GTR-05 — Redesign the main viewer interface
**Priority:** P1 | **Effort:** M

- Introduce a consistent premium visual identity using charcoal, ivory and restrained yellow accents.
- Improve typography, spacing and visual hierarchy.
- Make the guitar the dominant visual element.
- Consolidate viewer controls into a compact toolbar.
- Optimise desktop and mobile layouts.

**Acceptance criteria:** Existing navigation, catalogue and lighting functionality remain available without unnecessary visual clutter.

### GTR-06 — Generate actual guitar thumbnails
**Priority:** P1 | **Effort:** M

- Generate thumbnails directly from existing Three.js models.
- Use consistent camera angles, lighting and framing.
- Replace generic catalogue silhouettes with actual guitar renders.
- Automate thumbnail generation through CI.
- Produce optimised WebP assets.

**Acceptance criteria:** Every guitar has an accurate, consistently framed thumbnail that loads without initialising its 3D model.

### GTR-07 — Improve the collection browser
**Priority:** P1 | **Effort:** M

**Dependencies:** GTR-02, GTR-06

- Redesign catalogue cards using actual thumbnails.
- Add filters for string count, manufacturer, bridge type, country and pickup configuration.
- Add sorting by year, manufacturer and model.
- Display collection counts dynamically.
- Preserve existing search and keyboard navigation.

**Acceptance criteria:** Users can easily locate any guitar using combined filters and search.

### GTR-08 — Add cinematic camera presets
**Priority:** P1 | **Effort:** M

Add camera presets for:

- Full front
- Full rear
- Body close-up
- Headstock
- Pickups
- Bridge
- Fretboard
- Three-quarter perspective

Use smooth transitions and model-specific camera targets.

**Acceptance criteria:** All presets frame the relevant components correctly across every guitar, including headless and nylon-string models.

### GTR-09 — Introduce model-specific studio lighting
**Priority:** P1 | **Effort:** M

- Extend the existing studio lighting system.
- Support per-guitar lighting overrides.
- Improve the presentation of metallic hardware, figured wood, glossy finishes and iridescent paint.
- Retain the existing lighting presets.
- Add a neutral inspection lighting mode.

**Acceptance criteria:** Materials remain visually accurate and identifiable under different lighting conditions.

### GTR-10 — Add fullscreen exhibition mode
**Priority:** P1 | **Effort:** S

- Hide interface elements in exhibition mode.
- Provide optional automatic guitar rotation.
- Support automatic progression through the collection.
- Allow immediate exit using Escape or touch controls.

**Acceptance criteria:** The website can operate as an uninterrupted digital guitar exhibition.

### GTR-11 — Add screenshot and wallpaper export
**Priority:** P1 | **Effort:** M

- Export the current guitar, lighting and camera configuration.
- Support transparent and studio backgrounds.
- Provide desktop, mobile wallpaper and square formats.
- Support high-resolution export up to 4K.

**Acceptance criteria:** Exported images contain the guitar without navigation controls or unwanted interface elements.

---

## Phase 3 — Advanced collection features

### GTR-12 — Implement side-by-side guitar comparison
**Priority:** P2 | **Effort:** L

**Dependency:** GTR-02

- Allow selection of two guitars.
- Display their 3D models side by side.
- Support synchronised rotation and zoom.
- Provide a specification comparison table.
- Highlight meaningful differences.
- Offer actual-scale and equal-framing modes.

**Acceptance criteria:** Any two guitars can be compared visually and technically.

### GTR-13 — Add interactive component hotspots
**Priority:** P2 | **Effort:** L

- Define model-specific component anchors.
- Add selectable hotspots for pickups, bridge, tuners, controls, neck and body.
- Display relevant specifications when selected.
- Move the camera towards the selected component.
- Allow hotspots to be disabled.

**Acceptance criteria:** Users can identify and inspect individual guitar components directly within the 3D viewer.

### GTR-14 — Build a collection overview
**Priority:** P2 | **Effort:** M

**Dependency:** GTR-02

Display collection statistics covering:

- Manufacturers
- Countries of manufacture
- Production years
- String configurations
- Pickup manufacturers
- Bridge types
- Body and fretboard materials

**Acceptance criteria:** All statistics are calculated dynamically from the guitar catalogue.

### GTR-15 — Add guitar history and provenance
**Priority:** P2 | **Effort:** M

- Add an optional editorial section for each guitar.
- Support production history, artist associations, rarity and notable characteristics.
- Allow owner notes and acquisition stories.
- Support reference photographs and source links.
- Clearly distinguish verified facts from estimates.

**Acceptance criteria:** Each guitar can have its own museum-style information page without affecting the main viewer.

### GTR-16 — Add private collection management
**Priority:** P2 | **Effort:** L

**Dependencies:** GTR-01, GTR-02

- Record purchase dates, prices and current estimated valuations.
- Track maintenance, modifications and string replacements.
- Support receipts, certificates and serial numbers.
- Implement secure private storage and access control.
- Support data export.

**Acceptance criteria:** Private records are accessible to the owner but never included in public website assets.

### GTR-17 — Add guitar audio demonstrations
**Priority:** P2 | **Effort:** M

- Associate audio recordings with individual guitars.
- Support clean, crunch, high-gain and DI recordings.
- Display amplifier, preset and pickup configuration.
- Implement consistent playback volume.
- Avoid autoplay.

**Acceptance criteria:** Users can listen to and compare guitar recordings using consistent recording conditions.

---

## Phase 4 — Experimental features

### GTR-18 — Build an interactive virtual luthier mode
**Priority:** P3 | **Effort:** XL

- Make pickup selectors and control knobs interactive.
- Animate tremolo systems where applicable.
- Add exploded views of major components.
- Illustrate pickup wiring and electronic configurations.
- Restore every component to its original position.

**Acceptance criteria:** Interactive behaviour reflects the actual hardware configuration of each supported guitar.

### GTR-19 — Build a blind guitar tone test
**Priority:** P3 | **Effort:** M

**Dependency:** GTR-17

- Randomly select guitar audio recordings.
- Hide the identity of the instrument.
- Allow users to guess which guitar is playing.
- Reveal the guitar and relevant specifications.
- Track scores across multiple rounds.

**Acceptance criteria:** Users can complete a blind comparison without visual or volume-based clues revealing the answer.

### GTR-20 — Create a virtual guitar showroom
**Priority:** P3 | **Effort:** XL

- Build a virtual exhibition environment.
- Display guitars on stands or wall mounts.
- Support navigation throughout the showroom.
- Allow individual guitars to be selected for inspection.
- Add configurable lighting and exhibition layouts.
- Load models progressively according to visibility.

**Acceptance criteria:** The complete collection can be explored within an interactive 3D showroom without loading every high-detail model simultaneously.

---

## Global requirements

Apply these requirements to every ticket:

- Preserve existing guitar models and their accuracy.
- Reuse the existing Three.js architecture where practical.
- Avoid unnecessary framework migrations.
- Maintain GitHub Pages compatibility for all public-facing features.
- Preserve existing guitar deep links.
- Support desktop, mobile and touch controls.
- Include appropriate tests and regression checks.
- Keep changes isolated into individual pull requests.
- Document major architectural decisions.
- Do not introduce paid dependencies without approval.
- Do not expose private collection information.
