# The Vault

This is a Vite app built with plain JavaScript ES modules and Three.js. The
viewer builds the guitars, textures and studio procedurally in the browser.
Preserve the individual instruments' proportions, hardware and finishes when
changing shared code.

## Run locally

- Use Node 22.12+ and npm. Run `npm ci` on a fresh checkout.
- Run `npm run dev -- --host 127.0.0.1` and open the URL Vite prints in a
  WebGL2-capable browser. Opening `index.html` directly skips module resolution.
- Run `npm run build` for a production build and `npm run preview` to inspect it.
  Treat `dist/` and `node_modules/` as generated files.

## Find the right code

- `index.html` holds the minimal page markup linking `src/viewer/styles.css`
  and `src/viewer/main.js`. See [DESIGN.md](DESIGN.md) for the visual design
  system, color and typography tokens, component rules and responsive layouts.
- `src/viewer/main.js` owns selection, the finish-swatch rail, Collection
  overlay and fallback UI. Keep it independent of Three.js. It checks WebGL2
  before importing `src/viewer/stage.js`, which owns the scene, camera,
  controls, model placement and demand-driven render loop.
  The single-guitar view fits the model to the same `#preview` rectangle
  used for the static image. Desktop users can toggle the adjacent guitars.
  `src/viewer/studio.js` owns lighting presets, environment reflections,
  on-demand shadow updates, the adaptive floor reflector, tone mapping and
  postprocessing (`src/viewer/galleryWall.js` generates the 3D illuminated
  guitar gallery showcase wall).
  `src/viewer/optimizeModel.js` batches static single-material meshes and
  prunes sub-texel shadow casters once per loaded guitar. See
  [PERFORMANCE.md](PERFORMANCE.md) for quality tiers, diagnostics and benchmarks.
- `src/viewer/hotspots.js` holds model-specific component anchors (in builder
  local mm), hotspot labels and public specification callouts for tuners, neck,
  body, pickups, bridge and controls without importing Three.js.
  `src/viewer/cameraPresets.js` transforms those anchors into slot-local vectors
  and adds dedicated `controls` and headless `tuners` camera targets;
  `src/viewer/stage.js` projects them to screen coordinates per rendered frame.
- `src/viewer/catalog.js` builds a searchable index from public records and
  installed hardware. Search and filters apply together. Each filter counts
  options using the search and all other filters. Sort only the results and
  keep each original index for stage selection. Year order uses the documented
  year or the start of a production range, with undated models last.
- `src/collection.js` exports `instruments` in display order and
  `loadInstrument(spec)`. Each guitar uses a lazy `load: () => import(...)`
  function so Vite code-splits every builder into its own chunk. Entries
  awaiting photos can set `placeholder: true` to load
  `src/guitars/placeholders.js` lazily.
- `src/specifications.js` derives the viewer's `brand` and ordered `details`
  from the public records. Use the structured fields for comparisons and
  filters. The detail rows also contain model-specific prose for display and
  search. `scripts/validate-collection.js` checks the records in Node before
  bundling, without importing the Three.js builders.
- `src/guitars/` holds all instrument builders:
  - `ibanez.js` shares `buildIbanezModel` across the RG752M-DY, PGM301, RG550
    and S1XXV (with custom Holy Diver prints, recessed front jack and ZR bridge
    in `s1xxv.js`). Start with the exported configurations at the end of the file.
  - `fenderYjm.js` shares `buildFenderYjmStrat` across the red and white variants.
  - Individual builders live in `iceman.js`, `lhm1.js`, `charvel89.js`,
    `lesPaulBfg.js`, `richardsonCutlass.js`, `rc7x.js`, `kiesel.js`, `jp7.js`,
    `cordoba.js` and `godinAcs.js`.
- `src/lib/` holds shared geometry and PBR helpers:
  - `carvedBody.js` builds carved and multi-cap bodies. Outline points describe
    the flat face in mm; the edge roll adds its radius on each side; carve
    functions and radii use metres. `rgBody.js` shares the RG perimeter and heel
    between `ibanez.js` and `lhm1.js`. After moving a contour, check the
    pickguard, strap pins, jack and cover plates against it.
  - `neckBuilder.js` provides `createScaleMetrics`, `buildNeckShaft`,
    `buildFretboard` (radiused surface, side skirts, end cap, curved frets,
    face/side dots) and `addStringSegments`.
  - `hardware.js` provides `roundedRectShape`, `createCanvasTexture`,
    `createDecalMesh`, `addStrapPin`, `addCavityPlate`, `addBatteryBox`,
    `addDomeKnob`, `createScrewGeometry` and `sampleBodyRim`.
  - `headstocks.js` shares tuner geometry and draws decals from local vector
    paths (`ibanezMark.js`, `fenderMark.js`). `inlineTuners` returns post
    positions in string order, including for the reverse PGM301.
  - `stringAction.js` sets the strings, saddles and pickup clearances for the
    shared Ibanez models, both YJMs, the Kiesel and the Richardson Cutlass.
    Bass and treble action are measured in metres from the 12th fret crown to
    the underside of the string.
  - `pickups.js` provides rounded bobbins and single-coil covers. Keep enclosed
    soapbars and model-specific housings separate.
  - `materials.js` provides shared PBR materials, cached texture maps and contact
    shadows. Use `mulberry32(seed)` for repeatable procedural detail. Clone a
    shared map before changing its repeat or offset for one model.

## Add or refine a guitar

1. Use the closest existing builder in `src/guitars/` as a reference, reusing
   helpers from `src/lib/`. Keep model-specific changes local to its
   configuration or variant. Match reference photos from the front, side and
   back where available.
2. Return a `T.Group` synchronously from the builder. Builders use metres, with
   +Y toward the headstock and +Z toward the strings. Some outline arrays are
   in mm — convert once. Builders start with `group.rotation.set(0.04, -0.18, 0)`
   and `group.position.y = -0.055` (the Iceman omits the Y offset).
3. For a new model, add an entry in `src/collection.js` with a unique, stable
   lowercase `id` for links such as `?guitar=pgm301`, `name`, `manufacturer`,
   `category`, `strings`, `shape`, `finish`, `swatch`, `tags`, `summary`, and a lazy
   `load: () => import('./guitars/...').then(...)` loader. Follow the
   specification conventions below and update the display order test.
4. Leave scene placement and batching to `ensureSlot` and `select` in
   `src/viewer/stage.js`. They cache models on first use and detach offstage
   slots for later reuse. Leave eviction and shared resource disposal to
   `src/viewer/modelCache.js`. Avoid rebuilding meshes per frame or disposing
   resources in navigation handlers.
5. After adding or visibly changing a model, run `npm run render:fallbacks`
   and `npm run render:thumbnails`. Review the WebPs in `public/fallbacks/`
   and `public/thumbnails/` before committing.
   See [PERFORMANCE.md](PERFORMANCE.md#static-view) for the capture workflow.

## Public specifications

- Use `null` for unknown facts. Use `year` for a documented single year,
  `productionYears: [first, last]` for a range and `reissueOf` for a historical
  design year. Keep `country` of manufacture separate from an optional
  `assemblyCountry`.
- `factory` holds `scaleLengthMm` (a number or `{ bass, treble }` for multiscale),
  `fretCount`, `materials` (body, neck, fretboard and optional top), `bridge`
  (type and model) and `pickups` (configuration and manufacturer/model by
  position, or `set` when only the set is known).
- Keep the current `tuning` (name and notes from low to high) separate.
  Record only confirmed changes under `modifications`. For example, the
  ICT700 overrides only `modifications.pickups.bridge`. An undocumented
  modification history is `null`.
- Return ordered `[label, value]` pairs from `describe`. It receives the
  installed components and individual material fields. Use only known
  values in the rows and keep model-specific finishes and hardware details.

## Collection privacy

Keep serial numbers, valuations, purchase records and owner notes outside this
repository. Use only public model and factory markings on decals and plates.
Check reference images and metadata before adding them. Vite copies files in
`public/` into the site even if Git ignores them.

## Verify changes

Run `npm test` for catalogue, render, thumbnail and fallback asset checks. Run `npm run build` after code
changes. It runs the tests and checks the public source and built
files for common private fields, amounts and stamped numbers. This text check
cannot inspect images or replace manual review. The build doesn't execute the
model builders or compile WebGL shaders.

- Run `npm run test:viewer` and `npm run test:fallbacks` against the production
  build for viewer changes.
  Install Playwright Chromium once with `npx playwright install chromium`.
- Navigate to the affected guitar and back in the browser. Check the console,
  name and specs. For shared changes, cycle through all guitars including wraparound.
- Rotate and zoom in on both faces and the edges. Check string alignment from
  saddle to nut, floating hardware, clipping and flickering surfaces. Compare
  finishes under Obsidian, Eclipse and Luthier with Optics on and off.
- For viewer changes, check desktop and narrow screens, arrow keys, navigation
  buttons, side-guitar clicks, Prev & Next visibility, Collection overlay
  filtering/search, swatch rail, drag rotation, double-click rotation reset and
  wheel or pinch zoom. Preserve reduced-motion behavior.
