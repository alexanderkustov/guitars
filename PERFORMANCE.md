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

## Static view

The catalogue, selection and deep links load before the 3D stage. A WebGL2
context with renderable half-float targets is required for the studio. If it
is unavailable, the viewer skips the Three.js download. A stage import,
initialization, shader or frame failure, or a lost context, also switches the
viewer to static images. **Retry 3D** reloads the selected URL to request a
fresh context and retry failed module downloads.

A failed individual builder affects only that selection. Other models can
still render in 3D. If the selected model is still loading after 12 seconds,
the viewer requests its static image while the import continues. A successful
frame replaces the image. If the image also fails, the catalogue and specs
remain usable. Reduced motion disables stage interpolation, camera damping and
UI transitions, including when the preference changes during a session.

### Capture and verification

Run `npx playwright install chromium` once. Run `npm run render:fallbacks`
on a WebGL2-capable machine to regenerate all 16 transparent 800 × 1920 WebPs.
The capture script uses the existing builders, default studio lighting and
a fitted orthographic camera. It exports directly from the render canvas,
excluding the backdrop, floor and viewer controls. Review the results and
include the images in the repository so GitHub Pages builds need no browser.
Only the selected preview is requested when the viewer needs it.

Run `npm run build` and then `npm run test:viewer` for desktop controls,
catalogue layout and emulated touch gestures.
Run `npm run test:fallbacks` to test the production
bundle with WebGL disabled, blocked stage and model chunks, a missing image,
context loss and a simulated draw failure. The tests also exercise search,
selection, wraparound and recovery with reduced motion enabled.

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
