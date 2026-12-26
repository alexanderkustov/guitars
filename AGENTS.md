# Guitar collection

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

- `index.html` contains the UI, styles, camera, controls and animation loop.
  It also builds the **Ibanez Iceman ICT700** inline. Search for `icemanEntry`
  near the bottom to find its specs and the start of the carousel code.
- `collection.js` exports `instruments` in display order after the Iceman.
  Find the entry by name and follow its `customBuilder` import. The current
  custom builders define their own geometry and finishes, so editing a catalog
  field such as `color` alone won't change those models. The Mystic Dream JP7 uses
  `jp7.js` for the angle-dependent finish, 5+2 headstock and piezo hardware.
  Entries awaiting photos use `placeholder: true` and a study silhouette in
  `placeholders.js`. Replace those fields with `customBuilder` when modeling
  the instrument, preserving its URL ID. Update its summary and details too.
  The generic path in `buildInstrument(spec)` is a fallback for unassigned models.
- `ibanez.js` shares `buildIbanezModel` across the RG752M, PGM301, RG550 and
  S1XXV. The custom Holy Diver prints, recessed front jack and ZR bridge
  are in `s1xxv.js`. Start with the exported configurations at the end of the file.
  `fenderYjm.js` shares `buildFenderYjmStrat` across the red and white variants.
  The other custom builders live in `lhm1.js`, `rc7x.js`, `kiesel.js`,
  `cordoba.js` and `charvel89.js`.
- `carvedBody.js` builds the Fender, Charvel, Kiesel, JP7 and non-Iceman Ibanez
  bodies. Outline points describe the flat face in mm. The edge roll adds its
  radius on each side. Carve functions and radii use metres. `rgBody.js` shares
  the RG perimeter and heel between `ibanez.js` and `lhm1.js`. After moving a
  contour, check the pickguard, strap pins, jack and cover plates against it.
- `headstocks.js` shares tuner geometry and draws decals from local vector
  paths. `inlineTuners` returns post positions in string order, including for
  the reverse PGM301. The CBS outline lives in `fenderYjm.js` and the headless
  string locks in `kiesel.js`. Check both faces at high zoom after changing them.
- `stringAction.js` sets the strings, saddles and pickup clearances for the
  shared Ibanez models, both YJMs and the Kiesel. Bass and treble action are
  measured in metres from the 12th fret crown to the underside of the string.
- `pickups.js` provides rounded bobbins and single-coil covers. Keep enclosed
  soapbars and model-specific housings separate.
- `materials.js` provides shared PBR materials, cached texture maps and contact
  shadows. Use `mulberry32(seed)` for repeatable procedural detail. Clone a
  shared map before changing its repeat or offset for one model.
- `studio.js` owns lighting presets, environment reflections, tone mapping and
  postprocessing. `setupStudio` overrides the initial tone mapping in the HTML.

## Add or refine a guitar

1. Use the closest existing builder as a reference. Keep model-specific changes
   local to its configuration or variant. Match reference photos from the front,
   side and back where available.
2. Return a `T.Group` synchronously. Custom builders use metres, with +Y toward
   the headstock and +Z toward the strings. Some outline arrays are in mm.
   Convert once. The generic builder instead scales its whole group by `0.001`.
   Custom builders start with `group.rotation.set(0.04, -0.18, 0)` and
   `group.position.y = -0.055`.
3. For a new model, import the builder in `collection.js` and add an entry with
   a unique, stable lowercase `id` for links such as `?guitar=pgm301`,
   `name`, `summary`, `details` as `[label, value]` pairs, and `customBuilder` as
   a function reference. Keep the displayed specs in sync with the model.
4. Leave scene placement to `ensureSlot` and `updateStage` in `index.html`.
   They cache models on first use and detach offstage slots for later reuse.
   Avoid rebuilding meshes per frame or disposing resources on navigation.

## Verify changes

There are no test or lint scripts. Run `npm run build` after code changes.
The build doesn't execute the model builders or compile WebGL shaders.

- Navigate to the affected guitar and back in the browser. Check the console,
  name and specs. For shared changes, cycle through all guitars including wraparound.
- Rotate and zoom in on both faces and the edges. Check string alignment from
  saddle to nut, floating hardware, clipping and flickering surfaces. Compare
  finishes under Obsidian, Eclipse and Luthier with Optics on and off.
- For viewer changes, check desktop and narrow screens, arrow keys, navigation
  buttons, side-guitar clicks, Prev & Next visibility, drag rotation, double-click
  rotation reset and wheel or pinch zoom. Preserve reduced-motion behavior.
