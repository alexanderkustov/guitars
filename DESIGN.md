# Design System: The Vault

This document defines the visual design system for **The Vault — 3D Guitar Showcase**, following the [`awesome-design-md`](https://github.com/VoltAgent/awesome-design-md) specification. Pair it with [AGENTS.md](AGENTS.md) (architecture, builders, and verification) when creating or refining any UI surface, overlay, control, or studio presentation.

---

## 1. Visual Theme & Atmosphere

**The Vault** is a viewport-locked, dark-studio exhibition interface built around real-time procedural 3D instruments. Its visual language pairs **architectural gallery minimalism** with **editorial poster typography** and **precision luthier instrumentation**.

Rather than competing with vivid lacquers, figured tops, iridescent finishes, and polished hardware, the UI recedes into warm charcoal darkness (`#10100f`–`#191918`). Chrome floats directly over the WebGL stage on frosted smoked-glass surfaces edged by 1px warm-ivory hairlines (`#f8f4e833`). A single chromatic accent — **Luthier Gold (`#ffdb53`)** — signals brand identity, active states, focus rings, interactive handles, and live signal paths.

### Key Characteristics

- **Instrument-First Framing:** The 3D guitar (or its static WebP fallback) owns the central visual field via a shared `#preview` framing rectangle; directional edge scrims preserve text contrast without trapping the instrument inside opaque boxes.
- **Warm Dark-Room Monochrome + Single Gold Accent:** Near-black warm obsidian backgrounds, parchment-ivory foreground ink (`#f6f3ea`), warm stone metadata (`#bcbab3`), and disciplined gold (`#ffdb53`) highlights. No secondary UI brand color ever appears.
- **Poster Display Meets Precision UI:** Condensed, all-caps `Bebas Neue` display titles anchor each instrument like a museum placard, contrasted against clean geometric variable `Manrope` UI copy and `tabular-nums` technical readouts.
- **Frosted Glass & Hairline Separation:** Floating panels rely on dark translucent backgrounds, `16px–20px` backdrop blur, and subtle 1px translucent borders instead of heavy opaque cards or bright gradients.
- **Tactile, Keyboard-Native & Progressive:** Every 3D action has a crisp keyboard shortcut, accessible focus ring, touch-safe hit target, reduced-motion fallback, and full static-image parity when WebGL2 is unavailable.

---

## 2. Color Palette & Roles

All UI colors live in [src/viewer/styles.css](src/viewer/styles.css) with `color-scheme: dark`.

### Core CSS Tokens (`:root`)

| Token | Hex / Value | Name | Functional Role |
| :--- | :--- | :--- | :--- |
| `--ivory` | `#f6f3ea` | Warm Ivory | Primary foreground text, display titles, active icons, hotspot pin cores |
| `--muted` | `#bcbab3` | Warm Stone | Secondary prose, metadata facts, subtitles, counters, `<dt>` labels, hints |
| `--gold` | `#ffdb53` | Luthier Gold | Sole chromatic accent: pick mark, eyebrows, focus rings, active states, live wiring |
| `--panel` | `#191918` | Charcoal Panel | Primary modal container background (`.catalog-panel`, `<option>` dropdown menus) |
| `--edge` | `#f8f4e833` | Warm Hairline | Standard 1px border (`20%` warm ivory) for dock, popovers, panels, inputs, pills |

### Canvas, Backdrop & Scrim Hierarchy

| Role | Hex / Value | Usage |
| :--- | :--- | :--- |
| Page Base / Theme Color | `#10100f` | `body` background, `<meta name="theme-color">`, `#catalog-search` input well, scrim base |
| Stage Radial Core | `#44423d` | Center-right warm studio haze behind the hero guitar (`59% 40%` desktop, `50% 40%` portrait) |
| Stage Radial Mid | `#1d1d1c` | Mid-field vignette falloff at `47%` |
| Stage Radial Edge | `#0e0e0d` | Deep perimeter studio falloff at `85%` |
| WebGL Clear Color | `#040507` | Initial Three.js renderer clear before studio environment renders |
| Editorial Edge Scrims | `#10100ff2` → `transparent` → `#10100f80` | Left-edge caption legibility fade and bottom dock grounding gradient (`#canvas-container::after`) |
| Detail Top Scrim | `#10100fd9` → `transparent` | Added in `.detail` close-up views so top masthead controls stay legible over bright hardware |

### Elevated Surfaces & Translucent Chrome

| Surface | Hex / Value | Blur / Border | Usage |
| :--- | :--- | :--- | :--- |
| Specs Drawer | `#181816` | Solid; `border-right: 1px solid var(--edge)` | Left-anchored `#setup` `<dialog>` (backdrop `rgba(8, 8, 7, 0.44)`) |
| Hotspot Inspection Card | `#181816f2` | `blur(20px)`; `1px solid var(--edge)` | Floating `#hotspot-card` component readout |
| Camera Views Popover | `#191917f5` | `blur(20px)`; `1px solid var(--edge)` | Native `#camera-views` popover menu |
| Virtual Luthier Bench | `#191918f7` | `blur(20px)`; `1px solid var(--edge)` | Floating `#luthier` interactive workbench |
| 3D Vertical Toolbar | `#191917cc` | `blur(16px)`; `1px solid var(--edge)` | Right-edge `#tools` floating capsule |
| Outline Pill Surface | `#1c1c1a77` | `1px solid #f8f4e84a` | `Specifications` button |
| Collection Backdrop | `#050504b8` | `blur(16px)` | Full-viewport `#catalog-overlay` modal scrim |
| Catalog Guitar Card | `#222221` (`#2a2a28` hover) | `1px solid #ffffff1f` (`#ffffff66` hover, `var(--gold)` active) | `.catalog-card` tiles in Collection grid |
| Card Thumbnail Stage | `#615f58` → `#393936` → `#292928` | Radial ellipse at `48% 46%` | `.card-thumb` studio lit well behind 52°-rotated WebP renders |
| Segmented Mode Track | `#090908aa` | None (`radius: 12px`) | Recessed `.bench-modes` switcher well (`Controls / Wiring / Exploded`) |
| Floating Tooltips | `#141413` / `#222220` / `#161614eb` / `#121211ef` | `1px solid var(--edge)` on swatch & hotspot tags | `#tools` labels, `#swatch-tip`, `.hotspot-tag`, `.bench-pin` tips |

### Typography & Neutral Ink Scale

| Level | Hex | Usage |
| :--- | :--- | :--- |
| Primary Ink | `#f6f3ea` (`--ivory`) | Headlines, body values (`<dd>`), active button text |
| Control Secondary | `#e6e5de` / `#e0dfd8` / `#deddd6` / `#dddcd5` | Inspection-mode facts/hints (`#e6e5de`), card status/date badges, filter chip text, masthead switches |
| Muted Metadata | `#bcbab3` (`--muted`) | Facts row, `<dt>` specification keys, counts, helper copy |
| Subtle / Placeholder | `#aaa9a2` | `.nav-dir` ("Previous" / "Next"), search placeholder text |
| Disabled Control | `#97978f` | Disabled `#catalog-clear` action |
| Inactive Schematic | `#83837e` | Unrouted pickup paths in Virtual Luthier wiring SVG |
| Dark Ink on Gold | `#141413` / `#161610` / `#191911` | High-contrast icon/label ink inside solid `--gold` active fills |

### Accent & Hairline Border Tints

| Token Family | Values | Usage |
| :--- | :--- | :--- |
| Gold Tints | `#ffdb5312`, `#ffdb5314`, `#ffdb5317`, `#ffdb531a`, `#ffdb532b` | Active filter pills, active toolbar icons, selected camera view, active bench switches, switch track fill, active hotspot halo |
| Gold Border Accent | `#ffdb5380` | Active filter chip border, active hotspot floating tag border |
| White Micro-Fills | `#ffffff05`, `#ffffff08`, `#ffffff09`, `#ffffff0d`, `#ffffff1a`, `#ffffff20` | Input/select resting tint, circular close buttons, `<kbd>`, popover row hover, pill hover, close hover |
| Structural Dividers | `#ffffff1c`, `#ffffff1f`, `#ffffff20`, `#ffffff24`, `#ffffff26` | Section hairlines, catalog card outline, `<dt>` top rules, modal frame, `<kbd>` border |
| Interactive Borders | `#ffffff47`, `#f8f4e84a`, `#ffffff66`, `#ffffff88` | Dock arrow rings, `.outline` & switch track borders, hovered cards, hovered buttons/controls |

### 3D Studio Lighting & Gallery Wall Presets

Defined in [src/viewer/studio.js](src/viewer/studio.js) and [src/viewer/galleryWall.js](src/viewer/galleryWall.js). UI chrome must remain legible across all four lighting moods:

| Preset | Stage Background | Lighting Character | Floor & Gallery Wall | Tone Mapping & Optics |
| :--- | :--- | :--- | :--- | :--- |
| **Obsidian** *(default)* | `#06070a` / `#161922` / `#030406` | Warm key (`#fff6ea`) + cool sky fill (`#cbe0ff`) + warm rim (`#ffe9cf`) | Honed obsidian planar reflector + smoked-bronze (`#221d18`) 14-LED cognac vitrines | `NeutralToneMapping` (exp `0.98`), HDR specular bloom (`>1.08`), CAS sharpening, film vignette & micro-grain |
| **Eclipse** | `#000000` pure black | Dramatic peach-gold (`#ffc490`) & cobalt (`#899aff`) edge rim strips + violet bounce | Floor hidden; vitrines dimmed (`eclipseFade: 1`) | `NeutralToneMapping` (exp `1.12`), full HDR optics + local accent point lights |
| **Luthier** (`showroom`) | `#131519` / `#252830` / `#0a0b0e` | Clean daylight key (`#ffffff`) + broad studio softboxes | Brighter slate floor glaze + illuminated bronze (`#2c251f`) vitrines | `NeutralToneMapping` (exp `0.96`), full HDR optics |
| **Inspection** | `#515151` flat mid-grey | Neutral pure-white (`#ffffff`) even studio light, no per-guitar yaw/tints | Floor & gallery wall hidden | `LinearToneMapping` (exp `0.96`), bloom & film optics bypassed for true material inspection |

---

## 3. Typography Rules

### Font Families

Both primary fonts are bundled locally via Fontsource (zero runtime dependency on external font CDNs):

- **Display:** `'Bebas Neue', sans-serif` (`@fontsource/bebas-neue/latin-400.css`, single weight `400`, inherently uppercase condensed grotesque)
- **UI & Body:** `Manrope, sans-serif` (`@fontsource-variable/manrope`, variable weight `200–800`, `font-display: swap`)
- **Keyboard Hints:** `ui-monospace, monospace` (for `<kbd>` shortcut badges)

### Hierarchy

| Role | Selector(s) | Font | Size | Weight | Line Height | Tracking | Style / Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Stage Hero Title | `h1#instrument` | Bebas Neue | `min(9.7vw, 15.8vh)` | `400` | `0.88` | `-0.015em` | `.long` (>14 chars) uses `min(6.6vw, 11.6vh)`, `.wide` (>18 chars) uses `min(5.6vw, 10vh)` with balanced wrapping |
| Lineup Hero Title | `.lineup #instrument` | Bebas Neue | `min(3.5vw, 6vh)` | `400` | `1.0` | `-0.015em` | Compact top-left label when side guitars are shown |
| Drawer Heading | `#setup-title` | Bebas Neue | `48px` (`40px` ≤680px) | `400` | `1.0` | `-0.015em` | Full instrument name inside `#setup` |
| Bench Heading | `#bench-title` | Bebas Neue | `36px` (`24px` portrait) | `400` | `1.0` | `0` | Active guitar title in Virtual Luthier |
| Hotspot Title | `#hotspot-title` | Bebas Neue | `34px` (`28px` portrait, `24px` short landscape) | `400` | `1.02` | `-0.01em` | `text-wrap: balance` |
| Collection Title | `#catalog-title` | Manrope | `25px` (`21px` ≤680px) | `750` | `1.4` | `-0.045em` | Sentence case ("Collection") |
| Card Model Title | `.card-name` | Bebas Neue | `24px` (`21px` ≤680px, `19px` ≤370px) | `400` | `1.04` | `0` | `text-wrap: balance` |
| Brand Wordmark | `.wordmark` | Manrope | `19px` (`17px` ≤980px, `15px` ≤680px) | `750` | `1.4` | `-0.045em` | Paired with `pick.svg` mark |
| Stage Facts | `#facts` | Manrope | `clamp(13px, 1.12vw, 17px)` (`12px` portrait) | `600` | `1.4` | `0` | `--muted`, gold dots between items, `1.3em` column gap |
| Stage Eyebrow | `.eyebrow` | Manrope | `14px` (`11px` drawer/hotspot/portrait, `10px` camera/luthier) | `750` | `1.4` | `0.25em` (`0.17em`–`0.22em` compact) | `uppercase`, `--gold`, leading `2px` bar (`32px` / `20px` / `18px` wide) |
| Body / Spec Value | `body`, `dd` | Manrope | `14px` | `500` | `1.4` (`1.6` in `dd`) | `0` | `-webkit-font-smoothing: antialiased` |
| Interactive Controls | `.outline`, inputs, selects, buttons | Manrope | `13px` (`14px` camera menu, `12px` bench/mobile) | `600–650` | `1.4` | `0` | Search input scales to `16px` ≤960px to avoid mobile zoom |
| Position Counter | `#position` | Manrope | `12px` | `600` | `1.5` | `0.13em` | `font-variant-numeric: tabular-nums`, `word-spacing: 0.25em`, current `<b>` in `--gold` |
| Micro-Labels | `dt`, `.nav-dir`, `.catalog-section-head`, `.card-maker`, `.card-status` | Manrope | `10px–11px` | `650–800` | `1.2–1.4` | `0.08em–0.18em` | `uppercase` (`tabular-nums` for status & year badges) |
| Keycap Hints | `kbd` | `ui-monospace, monospace` | `11px` | `400` | `1.2` | `0` | Inline framed keycap |

### Typographic Principles

- **Never use bold weights on `Bebas Neue`:** It ships exclusively at weight `400`; reserve weight variation (`500`, `600`, `650`, `750`, `800`) for variable `Manrope`.
- **Tabular figures for all numeric readouts:** Always apply `font-variant-numeric: tabular-nums` to counters (`#position`, `#catalog-count`), year badges (`.card-date`), and slider outputs (`.bench-range output`).
- **Signature eyebrow bar:** Major section eyebrows (`.eyebrow`) use uppercase `--gold` tracking prefixed by a `::before` horizontal bar (`height: 2px`, `background: currentColor`).
- **Dynamic hero sizing** scales `#instrument` by the length of the model name, including its finish or edition. Portrait sizes are `min(10vw, 6.6vh)`, `min(8.5vw, 5vh)` for `.long` and `min(6.4vw, 4vh)` for `.wide`.

---

## 4. Component Stylings

### Brand Wordmark & Pick Mark

- **Mark (`src/viewer/pick.svg`):** Solid `--gold` (`#ffdb53`) geometric guitar pick (`viewBox="0 0 36 40"`) with three diagonal even-odd cutouts. Width `32px` in masthead (`24px` ≤680px), `28px` in Collection header (`22px` ≤680px).
- **Wordmark:** `Manrope` `750`, `-0.045em` tracking, `gap: 11px`, pushed left via `margin-right: auto`.

### Pill Buttons & Masthead Controls

- **Browse all** uses a solid gold pill with dark `#141413` text and grid icon, weight `800`, minimum height `44px` and hover fill `#ffe683`. The label stays visible at every width. The button sits above the startup splash and below the collection dialog.
- **Specifications** uses a translucent `#1c1c1a77` pill with a `1px solid #f8f4e84a` border, `46px` minimum height and a gold plus icon.
- **Masthead Text Controls (`#cycle-studio`, `#hotspots-toggle`):** Borderless transparent buttons (`min-height: 44px`, `padding: 0 5px`, `#dddcd5`). Lighting icon stays `--gold`; hovering turns label text `--gold`.
- **Hotspots Switch (`.switch-track` / `.switch-thumb`):** `30×17px` pill track (`#ffffff1a`, `1px solid #f8f4e84a`) with `11×11px` `--ivory` circle thumb. When `aria-checked="true"`, track fills `#ffdb532b`, border turns `--gold`, thumb turns `--gold` and translates `13px`.

### Hero Editorial Caption (`.caption`)

- The visible `h1#instrument` groups the gold maker label and the model. Its accessible name is the full catalogue name. A polite, atomic live region announces the new heading on selection.
- A finish or edition following ` · ` sits on a second line at 80% of the model size. Portrait and lineup views keep it inline at the model size.
- The caption lists string count or nylon type, scale, fret count or documented tuning, and pickup configuration. The heading description includes these values, the summary and the bridge. The region describes how to open Specifications and Browse all.
- Positioned at `left: 7.5%`, `top: calc(50% - var(--dock) * 0.32)`, `transform: translateY(-50%)`, `width: 34%`.
- `pointer-events: none` on the wrapper (re-enabled on `#open-setup`), subtle `text-shadow: 0 2px 16px #0003`.
- Fades to `opacity: 0` when `.inspecting` a hotspot; hidden entirely when `.bench-open`.
- In `.lineup` mode, shrinks to top-left (`top: 15%`, `left: var(--gutter)`, `width: 31%`), hides `#facts`, and strips `#open-setup` to an inline text link.

### 3D Vertical Toolbar (`#tools`) & Camera Views Popover (`#camera-views`)

- **Toolbar Capsule:** Anchored right (`right: var(--gutter)`, `top: calc(50% - var(--dock) * 0.26)`), `padding: 5px`, `border-radius: 28px`, `#191917cc`, `1px solid var(--edge)`, `backdrop-filter: blur(16px)`.
- **Tool Buttons:** `44×44px` circles (`border-radius: 50%`). Hover fills `#ffffff1a` with `#ffffff88` border. Active (`aria-pressed="true"`, `#camera.active`, or open popover) switches to `color: var(--gold)`, `background: #ffdb5314`. `#luthier-toggle` stays `--gold` at rest and inverts to `background: var(--gold); color: #161610` when `aria-expanded="true"`.
- **Tooltips:** Pure CSS `::after` (`content: attr(aria-label)`) floating `15px` to the left (`#141413`, `padding: 7px 11px`, `radius: 8px`, `12px`), shown on hover and `:focus-visible`, suppressed while `#camera-views` is open.
- **Camera Popover:** Native `popover` (`width: min(234px, 70vw)`, `padding: 10px`, `#191917f5`, `blur(20px)`, `border-radius: 18px`, `1px solid var(--edge)`, `box-shadow: 0 18px 48px #0007`). Preset rows are `min-height: 44px`, `padding: 0 12px`, `border-radius: 9px`, hover `#ffffff0d`, active `#ffdb5317` + `--gold`, displaying right-aligned `1–8` `<kbd>` badges.

### Exhibition mode

- Press **E** or select the fullscreen play icon in the 3D toolbar. The viewer hides the interface and edge gradients, centers the full front view and retains the chosen studio lighting. If fullscreen is unavailable, the exhibition fills the browser tab.
- Tap, move the pointer or use the keyboard to reveal the smoked-glass controls. They fade after three idle seconds and remain visible while a button has keyboard focus. Gold indicates active toggles. Short landscape screens place the controls in two rows beside the guitar.
- **Auto-next** advances every 24 seconds and wraps to the first instrument. **Rotate** turns the guitar slowly and defaults to off with reduced motion. Each setting works independently. The arrow keys still navigate, and dragging takes temporary control of rotation.
- **Exit**, **E** or **Escape** returns to the regular viewer with the current instrument selected. The screen stays awake during a visible exhibition when the browser and power policy allow it.

The exhibition controller in `src/viewer/exhibition.js` schedules navigation when the selected guitar is ready and pauses the timer in hidden tabs. The stage applies rotation in its existing render loop and keeps warming adjacent models between frames.

### Bottom Navigation Dock & Finish-Swatch Rail (`.bottom-dock`)

- Clicking or tapping either adjacent lower display case on the gallery wall selects the previous or next guitar. Hovering a case highlights its matching dock arrow. The upper row and farther cases are decorative. In lineup mode the two foreground guitars take over these controls.
- Full-gutter footer (`height: var(--dock)`, `border-top: 1px solid var(--edge)`), three-zone flex bar (`Prev`, center `Position + Swatch Rail`, `Next`).
- **Prev / Next Buttons (`.nav-btn`):** `max-width: 320px`, `gap: 16px`, paired with a `44×44px` circular `.arrow` (`1px solid #ffffff47`; hover turns `#ffffff1a` bg, `#ffffff88` border, `--gold` stroke) and truncated `.nav-dir` + `.nav-name` preview.
- **Finish-Swatch Rail (`#swatch-rail`):** Each guitar renders a `14×14px` circular `.swatch-pill` filled with its procedural finish gradient (`box-shadow: inset 0 0 0 1px #ffffff38`) centered in a `clamp(24px, 2.15vw, 34px) × 30px` button. Category breaks add `.group-gap` (`margin-left: 10px`). Hover scales the dot `1.2×`; active (`aria-current`) adds `outline: 1.5px solid var(--gold); outline-offset: 3px`. On hover or keyboard focus, `#swatch-tip` appears `32px` above the button with the maker, model, finish and a thumbnail in a `64×86px` frame. Escape dismisses the preview.

### Interactive 3D Component Hotspots (`#hotspots` & `#hotspot-card`)

- **Projected Pins (`.hotspot-pin`):** `36×36px` hit target (`44×44px` on `pointer: coarse`), translated via `translate3d(x, y, 0)`. Contains a `14×14px` `.hotspot-dot` (`#141413d9`, `1.5px solid #f6f3eae0`, dark ring shadow, inner `--ivory` dot). Back-facing pins drop to `opacity: 0.28` (`.is-behind`).
  - *Hover / Focus:* scales `1.22×`, border & core turn `--gold`, reveals pill `.hotspot-tag` (`radius: 99px`, `#161614eb`, `1px solid var(--edge)` — flips `.align-left` within `210px` of right edge).
  - *Active (`aria-pressed="true"`):* scales `1.28×`, solid `--gold` fill with `#141413` core, `0 0 0 5px #ffdb532b` outer glow, `--gold` tag text & `#ffdb5380` border.
- **Inspection Card (`#hotspot-card`):** `width: min(370px, 34vw)`, `max-height: calc(100dvh - var(--dock) - 132px)`, `padding: 22px 24px 24px`, `border-radius: 18px`, `#181816f2`, `blur(20px)`, `1px solid var(--edge)`, `box-shadow: 0 22px 60px #0009`. Header pairs eyebrow with `32×32px` circular prev/next/close buttons; `<dl>` rows separate with `1px solid #ffffff20` rules.

### Specifications Drawer (`#setup`)

- Native `<dialog>` flush-left (`width: min(430px, 100%)`, `height: 100%`, `padding: 36px`, `#181816`, `border-right: 1px solid var(--edge)`), dimmed backdrop `rgba(8, 8, 7, 0.44)`.
- Circular `36×36px` `.catalog-close` top-right, gold eyebrow, `48px` Bebas Neue title, muted summary, and hairline-divided `<dl>` (`dt` uppercase `--muted`, `dd` `--ivory` `line-height: 1.6`, `user-select: text`).

### Collection Browser Overlay (`#catalog-overlay`)

- **Modal Shell (`.catalog-panel`):** `max-width: 1320px`, `max-height: 1000px`, `--panel` (`#191918`), `border-radius: 20px`, `1px solid #ffffff24`, `box-shadow: 0 28px 80px #0009`, subtle `translateY(8px) → none` reveal over `#050504b8` + `blur(16px)`.
- **Header Controls:** `42px` height across search (`#10100f` fill, `radius: 10px`, `padding: 0 40px`, `/` `<kbd>` cue, `--gold` focus border), sort `<select>` (`radius: 10px`, custom CSS chevron `::after`), mobile `#toggle-filters`, and `42×42px` circular close button.
- **Filter Chips (`.catalog-filter`):** Pill `<label>` controls (`height: 36px`, `border-radius: 99px`, `#ffffff05`, `1px solid var(--edge)`) wrapping an invisible full-bleed native `<select>`. Active filter fills `#ffdb5312`, border `#ffdb5380`, text `--gold`. Right-aligned `#catalog-clear` in `--gold` (`#97978f` when disabled).
- **Guitar Cards (`.catalog-card`):** `border-radius: 14px`, `#222221`, `1px solid #ffffff1f` (`var(--gold)` when `.is-current`).
  - *Thumbnail (`.card-thumb`):* `aspect-ratio: 1.34`, radial spotlight well, WebP guitar rotated `52deg` with `drop-shadow(5px 5px 5px #0009)`, smoothly scales `1.04×` on hover. Top-left `.card-status` shows `On stage` with `6px` gold dot (or `01` index / `Awaiting photos`); bottom-right `.card-date` shows year.
  - *Metadata (`.card-info`):* `padding: 13px 14px 15px`, gold uppercase `.card-maker`, muted `.card-country`, `24px` Bebas Neue `.card-name`, and muted one-line `.card-specs`.
- **Footer (`.catalog-footer`):** `1px solid #ffffff1c` top border, instruction copy left, `<kbd>` legend right.

### Virtual Luthier Workbench (`#luthier` & `#luthier-handles`)

- **Panel (`#luthier`):** Left-floating `clamp(316px, 33vw, 394px)` card (`border-radius: 20px`, `padding: 16px 20px`, `#191918f7`, `blur(20px)`, `1px solid var(--edge)`, `box-shadow: 0 24px 64px #0006`).
- **Mode Switcher (`.bench-modes`):** Recessed `#090908aa` segmented rail (`radius: 12px`, `padding: 4px`); active mode fills solid `--gold` with `#191911` text.
- **Hardware Controls:** Switch rows (`36px` buttons, `radius: 8px`, active `#ffdb531a` + `--gold`), range sliders (`.bench-range`, `accent-color: var(--gold)`, right-aligned gold `tabular-nums` `<output>`), hairline-separated footer with pill `#bench-focus` toggle (`height: 39px`, `radius: 24px`).
- **Wiring Schematic (`#bench-diagram`):** Live inline SVG (`max-height: 205px`, `stroke-width: 1.6`); inactive paths render `#83837e`, active `.live` routes illuminate in `--gold` with `fill-opacity: 0.055` node fills.
- **3D Control Handles (`.bench-pin`):** `40×40px` (`36×36px` portrait) circular targets (`1.5px solid var(--gold)`, dual dark halos) with a `6×6px` orbiting gold dot (`--angle`) indicating knob/switch rotation; vertical drag adjusts dials, tap cycles switches, and handles intersecting `#luthier`, `#tools`, `.masthead`, or `.bottom-dock` auto-hide.

### Iconography & `<kbd>`

- **Inline UI SVGs:** `20×20px` default (`18px` catalog header, `16px` outline & hotspot steppers, `22px` rotate hint), `fill: none`, `stroke: currentColor`, `stroke-width: 1.6`, `stroke-linecap: round`, `stroke-linejoin: round`.
- **Keyboard Badges (`kbd`):** `padding: 3px 6px`, `border-radius: 4px`, `1px solid #ffffff26`, background `#ffffff09`, `11px ui-monospace, monospace`.

---

## 5. Layout Principles

### Viewport-Locked Exhibition Canvas

- `html, body, #viewer, #canvas-container` stay strictly `width: 100%; height: 100%; overflow: hidden`. Never introduce page-level scrollbars.
- Scrolling is confined inside dedicated containers (`#setup`, `#hotspot-card`, `#camera-views`, `.catalog-body`, `.bench-scroll`) with `overscroll-behavior: contain` and `scrollbar-width: thin` (`scrollbar-color: #ffffff38 transparent`).

### Unified `#preview` Framing Contract

Both the Three.js camera projection (`camera.setViewOffset` + `fitView` in [src/viewer/stage.js](src/viewer/stage.js)) and the static WebP fallback `<img>` measure the exact DOM rect of `#preview`:

| Viewer Mode | `#preview` Geometry | Purpose |
| :--- | :--- | :--- |
| Desktop Single *(default)* | `left: 38%`, `width: 42%`, `top: 5%`, `bottom: calc(var(--dock) + 18px)` | Balances left 34% caption against right-of-center guitar and right toolbar |
| Desktop Lineup (`.lineup`) | `left: 18%`, `width: 64%`, `top: 16%` | Widens horizontal stage for hero + flanking neighbor guitars |
| Virtual Luthier (`.bench-open`) | `left: max(40%, 360px)`, `right: calc(var(--gutter) + 66px)`, `top: 85px` | Clears the left workbench panel and right toolbar simultaneously |
| Portrait (`max-aspect-ratio: 1/1`) | `left: 10%`, `width: 80%`, `top: max(60px, 8%)`, `bottom: calc(var(--dock) + clamp(116px, 16.5vh, 180px))` | Centers instrument above stacked bottom caption (`bottom` lifts further in `.inspecting` and `.bench-open`) |

### Spacing & Structural Tokens

- **Horizontal Gutter (`--gutter`):** `clamp(26px, 4vw, 88px)` desktop → `5vw` portrait → `3vw` short landscape.
- **Bottom Dock Height (`--dock`):** `clamp(85px, 12vh, 118px)` desktop → `clamp(72px, 10vh, 95px)` portrait → `62px` short landscape.
- **Modal Inset (`--inset`):** `clamp(20px, 2.2vw, 32px)` desktop → `16px` ≤680px → `12px` ≤370px.
- **Grid Columns (`.catalog-grid`):** `5` (>1140px) → `4` (≤1140px) → `3` (≤960px or short height) → `2` (≤680px), with `14px` gap (`10px` ≤680px).
- **Pointer Passthrough:** Floating layout wrappers (`.masthead`, `.caption`, `#hotspots`, `#luthier-handles`, `#hint`) set `pointer-events: none`, selectively re-enabling `pointer-events: auto` on interactive child controls so empty stage space always accepts 3D drag gestures.
- **Text Selection:** `user-select: none` on `body` prevents accidental highlights during canvas rotation; explicitly restored (`user-select: text`) on `#setup`, `#hotspot-card`, and `#catalog-search`.

---

## 6. Depth & Elevation

### Visual Layering Stack

1. **Base Stage:** Full-bleed WebGL2 canvas (or static WebP fallback inside `#preview`).
2. **Editorial Scrims:** `#canvas-container::after` directional linear gradients — darkens caption/dock edges without introducing visible panel seams.
3. **3D-Projected Anchors:** `#hotspots` and `#luthier-handles` — screen-projected controls occluded cleanly behind UI bounding boxes in `main.js`.
4. **Persistent Stage Chrome:** `.masthead`, `.caption`, `#tools`, `#hint` / `#viewer-notice`, `.bottom-dock`.
5. **Contextual Glass Panels & Native Top Layer:** `#hotspot-card` (`blur(20px)`, `0 22px 60px #0009`), `#luthier` (`0 24px 64px #0006`), native `popover` `#camera-views` (`blur(20px)`, `0 18px 48px #0007`), native `<dialog>` `#setup` (`backdrop rgba(8, 8, 7, 0.44)`).
6. **Collection Modal (`z-index: 30`):** `#catalog-overlay` (`#050504b8` + `blur(16px)`) with `.catalog-panel` (`0 28px 80px #0009`) setting `viewer.inert = true` and pausing WebGL rendering while open.

### Border Radius Scale

| Radius | Usage |
| :--- | :--- |
| `4px` | `<kbd>` keyboard hint pills |
| `8px`–`9px` | Floating tooltips, camera preset rows, luthier switch buttons |
| `10px` | Search field, sort menu |
| `12px` | Recessed `.bench-modes` switcher track |
| `14px` | `.catalog-card` guitar tiles, swatch tooltip |
| `18px` | Floating detail cards (`#hotspot-card`, `#camera-views`) |
| `20px` | Major overlay panels (`.catalog-panel`, `#luthier`) |
| `24px`–`28px` | `#bench-focus` pill, `#tools` floating vertical capsule |
| `99px` / `50%` | `.outline` pills, filter chips, toggle switch, circular buttons, swatch dots, hotspot pins |

### Motion & Reduced-Motion Discipline

- **UI Micro-Transitions:** Fast `0.15s–0.24s` ease transitions for hover tint, active state, hotspot fade (`0.18s`), caption fade (`0.22s`), modal reveal (`0.2s` opacity + `8px` vertical settle), and thumbnail zoom (`scale: 1.04` over `0.24s`).
- **3D stage motion** uses a demand-driven render loop, `0.8s` camera moves and damped `OrbitControls` (`dampingFactor: 0.06`). Switching to a loaded neighbor takes `0.64s`. In the full guitar view, the wall slides as the outgoing guitar returns to its case and the incoming guitar comes forward.
- **Reduced Motion (`@media (prefers-reduced-motion: reduce)`):** Globally sets `transition: none !important`, removes hover scale transforms on cards/swatches/hotspots, disables `OrbitControls` damping, and snaps camera and guitar navigation transitions immediately.

---

## 7. Do's and Don'ts

### Do

- **Do** use the five `:root` variables (`--ivory`, `--muted`, `--gold`, `--panel`, `--edge`) and existing warm charcoal ramp (`#10100f`–`#2a2a28`) for every new panel, badge, or control.
- **Do** treat Luthier Gold (`#ffdb53`) as a precision signal for eyebrows, active states, focus rings, live routes, and primary icons — never as a large background wash.
- **Do** pair `Bebas Neue` (`400`) display headlines with variable `Manrope` body/UI controls and `tabular-nums` on every counter, date, or measurement.
- **Do** wrap all `:hover` visual treatments inside `@media (hover: hover)` so touch screens never get stuck hover states.
- **Do** keep new panels and overlays aligned with the `#preview` framing contract (either shifting `#preview` cleanly or using a native `<dialog>` / modal backdrop) and preserve `viewer.inert` / stage pausing on full-screen overlays.
- **Do** support keyboard shortcuts, visible `2px solid var(--gold)` focus rings, `prefers-reduced-motion`, and WebGL-less static fallback mode.

### Don't

- **Don't** introduce a second UI accent color (no purple gradients, cyan glow borders, neon greens, or generic blue links) — the instruments themselves supply all polychromatic color.
- **Don't** introduce light-mode surfaces, stark `#ffffff` fills, or cool blue-grey Tailwind slate palettes (`#0f172a` / `#1e293b`) that clash with the warm obsidian (`#10100f` / `#191918`) studio tone.
- **Don't** load remote fonts, CSS frameworks, or icon packs from external CDNs; keep fonts bundled via Fontsource and icons as minimal `stroke-width: 1.6` inline SVGs.
- **Don't** add opaque background boxes behind the hero `.caption` or `.masthead`; rely on `#canvas-container::after` directional scrims and subtle text shadows.
- **Don't** let non-interactive overlays swallow 3D orbit drags (`pointer-events: none` on containers, `pointer-events: auto` on controls) or allow body scrolling.
- **Don't** expose private collection fields, stamped identifiers, or monetary values in any UI copy, fixture, or built asset.

---

## 8. Responsive Behavior

### Breakpoints & Adaptation Rules

| Media Query | Layout & Component Adaptations |
| :--- | :--- |
| `max-width: 1140px` | Collection grid steps from `5` → `4` columns. |
| `max-width: 980px` | Bottom dock hides `.nav-preview` guitar names (keeping circular arrows + swatch rail); wordmark shrinks to `17px`; caption shifts to `left: 6%`; `#tools` padding tightens to `3px`. |
| `max-width: 960px`, `max-height: 540px` | Collection modal becomes edge-to-edge full-bleed (`padding: 0`, `border: 0`, `border-radius: 0`), grid steps to `3` columns, filter row collapses behind `#toggle-filters`, keyboard footer & `/` badge hide, `#catalog-search` rises to `16px`. |
| `max-aspect-ratio: 1/1` *(Portrait / Square)* | `--dock: clamp(72px, 10vh, 95px)`, `--gutter: 5vw`. Stage switches to stacked composition with a top masthead scrim (`10%`): `#preview` centers (`width: 80%`), `.caption` docks at bottom above `.bottom-dock` with right-aligned `82×44px` `"Specs"` pill, `#neighbors` & `#hint` hide, `#hotspot-card` docks at bottom (`max-height: 36dvh`), `#luthier` becomes a bottom sheet (`min(49dvh, 424px)`) hiding `.bottom-dock`. |
| `max-width: 680px` | Wordmark `15px` (`24px` pick); `#open-catalog` uses a compact `12px` label; `#swatch-rail` hides (leaving counter + arrows); Collection grid steps to `2` columns (`gap: 10px`) with 2-column expanded filter grid; `#setup` padding tightens to `24px`; `#tools` buttons shrink to `40px`. |
| `max-width: 550px` | Hotspots and lighting keep their accessible names and show only the switch and lighting icon. |
| `max-width: 370px` / `360px` | Compact catalog chrome (`--inset: 12px`, `19px` card titles, sort icon hidden). The wordmark and stage facts shrink to `13px` and `11px` respectively at `360px`. |
| `max-height: 540px` & `orientation: landscape` | Short-landscape mobile mode: `--dock: 62px`, `--gutter: 3vw`, `36×36px` toolbar buttons, hides `#hint`, `.nav-preview`, `#neighbors`, `#swatch-rail`; Collection header compresses to a single toolbar strip; `#luthier` shifts to `width: 44%` without `#bench-title`. |
| `max-height: 480px` & `min-width: 510px` | `#camera-views` popover switches to a 2-column × 4-row grid (`width: min(416px, 80vw)`). |
| `pointer: coarse` | `.hotspot-pin` hit targets expand from `36×36px` to `44×44px`; compact card/luthier header controls (`#hotspot-prev`, `#hotspot-next`, `#hotspot-close`, `#luthier-close`, `#luthier-reset`) expand to `40px` minimum touch dimensions. |

### Touch, Focus & Keyboard Ergonomics

- **Touch Targets:** Minimum `44×44px` for primary masthead actions, toolbar buttons, camera rows, dock arrows, and coarse-pointer hotspot pins (`42px` for catalog search/sort/filters on compact viewports).
- **Focus Indicator:** `outline: 2px solid var(--gold); outline-offset: 3px` (`-2px` inside compact popovers and `#luthier`).
- **Global Shortcuts:** `←` / `→` previous/next guitar · `G` Collection browser · `/` open & focus search · `1`–`8` camera presets · `H` component hotspots · `I` Inspection lighting · `L` Virtual Luthier · `E` Exhibition mode · `Esc` dismiss active overlay/panel/hotspot.

---

## 9. Agent Prompt Guide

### Quick Color Reference

```text
Canvas base / scrim:       #10100f
Stage spotlight radial:    #44423d -> #1d1d1c (47%) -> #0e0e0d (85%)
Modal / drawer surface:    #191918 (--panel) / #181816 (#setup)
Frosted panel glass:       #181816f2 or #191917f5 + backdrop-filter: blur(20px)
Floating toolbar glass:    #191917cc + backdrop-filter: blur(16px)
Card surface / hover:      #222221 / #2a2a28
Primary text:              #f6f3ea (--ivory)
Secondary / muted text:    #bcbab3 (--muted)
Primary & sole accent:     #ffdb53 (--gold)
Dark ink on gold fills:    #141413 / #161610 / #191911
Standard hairline border:  #f8f4e833 (--edge)
Active gold tint & border: #ffdb5314..#ffdb532b fill, #ffdb5380 border
```

### Quick Typography & Shape Reference

```text
Display titles:    400 'Bebas Neue', sans-serif (tight line-height 0.88-1.04, text-wrap: balance)
UI & body:         500-750 Manrope, sans-serif (tabular-nums on counters/years/outputs)
Eyebrows:          750 uppercase Manrope in #ffdb53, 0.17-0.25em tracking, 2px leading bar
Shortcuts:         11px ui-monospace in 4px-radius #ffffff09 pill (#ffffff26 border)
Icons:             Inline SVG, fill: none, stroke: currentColor, stroke-width: 1.6, round caps/joins
Radii:             4px kbd | 8-10px controls | 14px cards | 18-20px panels | 28px toolbar | 99px pills
```

### Example Component Prompts

- **Collection Overview Statistics View (GTR-14):**
  > "Add a Collection Overview section inside `#catalog-overlay` following `DESIGN.md`. Use `--panel` (`#191918`) modal chrome, `#222221` stat cards with `14px` radius and `1px solid #ffffff1f` hairlines, `Bebas Neue` (`400`) hero numbers with `tabular-nums`, uppercase `--gold` (`#ffdb53`) eyebrow bars, and monochrome horizontal breakdown bars tinted `#ffdb532b` / `#ffdb53` on `#ffffff09` tracks. No secondary accent colors or external chart libraries."
- **Guitar History & Provenance Drawer Section (GTR-15):**
  > "Extend the `#setup` `<dialog>` drawer following `DESIGN.md` to display an optional editorial Provenance section below specifications. Keep `#181816` solid background, `1px solid #ffffff20` hairline section dividers, `11px` uppercase `--gold` eyebrow with leading bar, `Manrope` `14px`/`1.6` `--ivory` copy with `user-select: text`, and subtle pill tags distinguishing verified facts from estimates."
- **Fullscreen Exhibition / Export HUD (GTR-10 / GTR-11):**
  > "Build a minimal floating Exhibition / Export control bar following `DESIGN.md`: `border-radius: 28px` frosted capsule (`#191917cc`, `backdrop-filter: blur(16px)`, `1px solid var(--edge)`), `44×44px` circular `stroke-width: 1.6` SVG buttons, active `--gold` (`#ffdb53`) states, `Esc` to exit, `@media (hover: hover)` hover rules, and zero transitions under `prefers-reduced-motion: reduce`."
