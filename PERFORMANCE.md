# Viewer performance

## Reproduce the navigation benchmark

Use Node 22.12+ and run the following from the repository root.

```sh
npm ci
npx playwright install chromium
npm run build
npm run benchmark
```

The benchmark starts a temporary Vite preview server on loopback. To compare
another production build, run `npm run benchmark -- /path/to/other/dist` from
this checkout. Keep the browser, machine, display refresh rate and power mode
the same. Close other GPU-intensive apps.

The script uses Playwright with headless Chromium, WebGL2 and motion enabled.
It starts at the ICT700, warms up Next and Previous, measures four alternating
steps, then visits all 16 guitars in order and wraps back to the start. It checks
guitar names, deep links and browser errors. It collects animation-frame timestamps
only when Three draws, counting all passes including reflections and shadows.
Intervals are between consecutive drawn frames within each step. They exclude
idle gaps and click-to-first-frame latency. These are browser frame intervals,
not GPU timer queries. Lower values are better.

## Measurements

One run per build on an Apple M5 with ANGLE Metal, Chromium 151.0.7922.34.
Baseline was `ac70f92`. Desktop used 1440 × 900 CSS pixels at DPR 2. The phone
profile used 390 × 844 at DPR 3 with touch emulation on the same Mac. It
measures the mobile rendering path, without simulating phone GPU speed,
memory limits or thermal throttling.

The median was 16.7 ms in all runs. Each pair below shows baseline → GTR-03,
before the viewer redesign.

| Profile and sequence | 95th percentile (ms) | Worst interval (ms) | Mean draw calls per frame |
| --- | ---: | ---: | ---: |
| Desktop, warm | 33.5 → 17.6 | 116.7 → 17.7 | 882 → 157 |
| Desktop, tour | 34.1 → 17.7 | 1533.3 → 700.0 | 1015 → 177 |
| Phone, warm | 17.6 → 17.6 | 33.2 → 17.8 | 315 → 74 |
| Phone, tour | 17.6 → 17.7 | 1500.0 → 684.3 | 375 → 85 |

Desktop frame pacing improved. Phone frame pacing was similar with fewer
draw calls. The worst intervals still show visible stalls when synchronous
builders generate complex textures on first use or following eviction.

| After wraparound | Three geometries | Three textures | Updated model storage estimate |
| --- | ---: | ---: | ---: |
| Desktop | 2800 → 193 | 151 → 75 | 183 MiB |
| Phone | 2800 → 119 | 151 → 58 | 147 MiB |

Peak sampled model storage during the tour was 226 MiB on desktop and
172 MiB on the phone profile. The baseline only exposed allocation counts.
The updated app stayed at high on desktop and medium on the phone profile.
Node tests exercise downgrade and recovery with synthetic slow and fast frames.

## Design and diagnostics

- The viewer still renders on demand. Only consecutive moving frames inform
  quality. Eight intervals over 24 ms in 30 lower quality by one tier. Six
  consecutive windows with at most one slow frame each raise it again. A single
  slow import cannot trigger a downgrade. Coarse pointers and devices reporting
  at most 4 GiB start and top out at medium.
- The HDR scene target owns MSAA. The canvas, output target and mirror avoid
  redundant multisampling. Bloom uses a half-size input and no depth attachments.
  Reflections and dirty shadows update on staggered frames during movement.
  The last frame refreshes both as needed. Eclipse still hides the floor.
- Cylinder caps and other grouped geometry can batch when Three uses a single
  material for the entire draw range. Multi-material meshes and meshes with
  children stay separate. Procedural texture generation uses integer noise
  cell wrapping and reuses row offsets for Sobel sampling. The Iceman uses
  seeded randomness so its grain and pearl pattern survive a rebuild.

| Tier | DPR cap | Pixel cap | Scene MSAA | Shadow | Mirror | Frames per refresh |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| High | 2 | 3.2 M | Up to 4× | 2048 | 512 | 2 |
| Medium | 1.75 | 2.1 M | Up to 4× | 1024 | 384 | 3 |
| Low | 1.25 | 1.2 M | Off | 1024 | 256 | 4 |

Builders remain lazy. The current guitar and both neighbors are protected.
A least-recently-used cache retains up to six models on desktop and four on
compact devices. Trimming runs after placement, including for late arrivals.
It drops the slot and resolved promise and disposes geometry, materials and
texture objects only after their last cached user leaves. Shared procedural
maps can remain in the materials library on the CPU for reuse.

Open `?stats&guitar=pgm301` and call `window.guitarStats()` in the console.
This returns the current tier, effective DPR, last frame's calls and triangles,
Three's allocated geometry and texture counts, cached model count and estimated
model buffer and texture bytes. The estimate counts unique attribute and index
arrays, and one RGBA8 allocation per image source plus one third for mipmaps
where enabled. It may include offscreen resources awaiting upload and excludes
studio targets, shader programs, driver overhead and CPU copies. It is an
estimate of model GPU storage, not a device memory reading.

## Camera presets

Open **Camera views** or press **1–8** to select a shot. Switching guitars
keeps the selected view. Double-clicking restores its angle at the current
zoom. **Reset view** returns to the original studio framing. Showing side
guitars also returns to the studio view.

`src/viewer/cameraPresets.js` records component positions and sizes in each
builder's local millimetres. Update the matching entry when moving hardware
or adding an instrument. Include the tuners and tailpiece in the measured
extents. The headless Kiesel uses the string locks for the headstock shot,
and the nylon models use the piezo saddles for the pickup shot.

The stage converts these measurements into targets once per cached model.
It fits the selected part to the CSS `#preview` rectangle and moves the camera
and orbit target together so the part stays centred during rotation. A new
shot starts from the current pose, even mid-transition. Reduced motion skips
the interpolation. With `?stats`, `window.guitarStats()` reports the selected
`view`, whether the camera is `transitioning` and whether a guitar switch is
animating (`switching`). Cached neighbors can move directly between the wall
and the foreground. Uncached instruments keep the static preview while loading.

## Virtual luthier

Use the wrench or press **L** in the interactive viewer. The studio lighting
preset named Luthier is independent of this mode.

- **Controls** lets you drag a knob vertically, tap a selector or use the
  labelled panel controls. Release the tremolo slider to return to rest.
  Use the panel for push/pull and push/push functions and for the closely
  spaced sliders on the Godin rosette.
- **Wiring** highlights the active pickups and output paths. The diagram
  illustrates signal flow without simulating sound or individual solder
  connections. Five-way HH positions use the standard
  [Kiesel dual-humbucker layout](https://kieselguitars.com/parts/switches/5-way-blade-switch)
  and the [Ibanez Prestige HH layout](https://www.hoshinogakki.co.jp/pdf/ibanez/products/EG/RG752MFS_00_01.pdf#page=2)
  as references. These are assumptions for the Zeus and RG752M respectively.
- **Exploded** separates the hardware and hides the strings. Drag the guitar
  to inspect it from behind. Reset all, closing the panel or switching guitars
  restores the original assembly.

The builders mark moving groups with `userData.luthierPart`. Keep each part's
screws and trim inside its group so batching preserves the pivot. The
`tremoloParts` helper separates stationary mounts from the deck and string
tails. The rig transforms each speaking length about its fixed nut end.
Only the selected instrument animates and rendering stops once it settles.

Run `npm run test:luthier` with Playwright Chromium to build and batch every
instrument, exercise each control and verify that resetting and closing
restore the original transforms and visibility.

## Studio lighting

Click or tap the lighting control to cycle through Obsidian, Eclipse, Luthier
and Inspection. Press **I** to switch between Inspection and the previous
studio, even after changing guitars. With `?stats`, `window.guitarStats()`
reports the preset key in `lighting` (`showroom` for Luthier) and whether
film effects are active in `optics`.

The three studio presets use the selected guitar's entry in `lightingByModel`
in `src/viewer/studio.js`. Light intensities are multipliers. The environment
rotates by `yaw` degrees, or `eclipseYaw` for Eclipse's coloured panels.
This keeps one cached reflection map per preset across the whole collection.
After tuning Obsidian, regenerate both sets of static images below.

Inspection uses the same white light sources and grey background for every
guitar. Linear tone mapping keeps detail in dark hardware. The gallery,
floor, bloom and film effects are hidden, while the scene keeps its usual
depth buffer and antialiasing.

## Static view

The catalogue, selection and deep links load before the 3D stage. A WebGL2
context with renderable half-float targets is required for the studio. If it
is unavailable, the viewer skips the Three.js download. A stage import,
initialization, shader or frame failure, or a lost context, also switches the
viewer to static images. **Retry 3D** reloads the selected URL to request a
fresh context and retry failed module downloads.

A failed individual builder affects only that selection. Other models can
still render in 3D. While a 3D model or static preview loads, the `#preview`
framing box displays an immediate guitar-shaped skeleton and, when WebGL2 is
available, fades in the instrument's lightweight thumbnail as a low-resolution
poster alongside a frosted-glass loading indicator. If the selected model is
still loading after 12 seconds, the viewer requests its full-resolution static
image while the import continues. A successful frame replaces the poster or
static image. If the image also fails, the catalogue and specs remain usable.
Reduced motion disables stage interpolation, camera damping, loading shimmer
and UI transitions, including when the preference changes during a session.

### Capture and verification

Run `npx playwright install chromium` once. After changing a model, regenerate
both sets of transparent WebPs on a WebGL2-capable machine.

| Command | Output | When the viewer requests it |
| --- | --- | --- |
| `npm run render:fallbacks` | `public/fallbacks/<id>.webp`, 800 × 1920 | Only when the selected guitar needs a static preview |
| `npm run render:thumbnails` | `public/thumbnails/<id>.webp`, 160 × 384 | For loading posters, Collection cards and individual swatch previews on hover or keyboard focus |

Both commands load the procedural builders one at a time with Obsidian
lighting and an orthographic camera fitted to each instrument's bounds.
The floor, backdrop and viewer controls are excluded. Thumbnail capture
renders at 640 × 1536 and halves each dimension twice before WebP encoding
to keep the strings and fretwork visible. The catalogue uses plain images
and falls back to the finish swatch if a thumbnail fails to load.

Review and commit both sets so local builds work without Chromium. The
GitHub Pages workflow regenerates thumbnails with Chromium's SwiftShader
software renderer before the build checks and publishes them in the Pages
artifact. It does not write back to the repository.

Run `npm run build` and then `npm run test:viewer` for desktop controls,
catalogue layout and emulated touch gestures.
Run `npm run test:fallbacks` to test the production
bundle with WebGL disabled, blocked stage and model chunks, a missing image,
context loss and a simulated draw failure. The tests also verify that opening
Collection decodes the correct thumbnail for every guitar without loading
additional scripts or full-size previews.

## GTR-05 viewer benchmark

The benchmark now uses the default single-guitar view. The desktop toolbar
can restore the neighbouring guitars. One full tour per profile on the same
Mac and Chromium version gave the following results.

| Profile | Median (ms) | 95th percentile (ms) | Worst interval (ms) | Mean draw calls per frame |
| --- | ---: | ---: | ---: | ---: |
| Desktop | 16.7 | 17.7 | 666.7 | 63 |
| Emulated phone | 16.7 | 17.7 | 700.0 | 67 |

The longest intervals still occur during model loading. Warm navigation
stayed below 18 ms per frame on both profiles in this run.

## Offloaded procedural texture generation

Shared PBR micro-surface/wood maps (`src/lib/materials.js`) and the heaviest
model-specific procedural finishes (Richardson Cutlass Buckeye Burl & Alder back,
Godin ACS Cedar & Mahogany, Ibanez LHM1 Flamed Maple & Nyatoh, Les Paul BFG
Cherry & Mahogany, Córdoba Stage Wine Burst & Mahogany, and Iceman Rosewood)
live as pure, Three.js-free recipes in `src/lib/proceduralTextures.js`.

`loadInstrument()` calls `prewarmInstrumentTextures(id)` in
`src/lib/textureForge.js`, which dispatches missing recipes to a module Web
Worker pool (`src/lib/textureWorker.js`) using `OffscreenCanvas` and transfers
the resulting `ImageBitmap`s zero-copy back to the main thread. Builders remain
synchronous and consume prewarmed bitmaps immediately, falling back cleanly to
synchronous main-thread generation when `Worker` or `OffscreenCanvas` is
unavailable.

Main-thread build time comparison on Apple M5 / Chromium 151 (shared materials
warm for per-guitar rows):

| Target | Before (ms) | After Worker prewarm (ms) | Reduction |
| --- | ---: | ---: | ---: |
| Shared `materials.js` set (9 recipes) | 225.3 | 0.2 | −99.9% |
| `richardson-cutlass-6` | 1289.7 | 177.6 | −86% |
| `godin-acs` | 307.5 | 90.8 | −70% |
| `lhm1` | 264.4 | 190.4 | −28% |
| `les-paul-bfg` | 204.1 | 113.0 | −45% |
| `cordoba-stage` | 127.9 | 14.4 | −89% |
