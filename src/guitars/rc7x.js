import { partGroup, addSelector, tremoloParts } from '../lib/luthierParts.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { carvedBody, armPlane } from '../lib/carvedBody.js'
import { createScaleMetrics } from '../lib/neckBuilder.js'
import { stringAction } from '../lib/stringAction.js'
import { roundedRectShape, sampleBodyRim } from '../lib/hardware.js'
import {
  heightCanvasToNormalTexture,
  getKnurledMetalNormalMap,
  getPebbledPlasticMaps,
  getWoodPBR,
  createBlackPlasticMaterial,
  createMetalMaterial,
  createContactShadow,
  mulberry32
} from '../lib/materials.js'

// ============================================================================
// ULTRA-DETAILED DEAN CUSTOM RUN RUSTY COOLEY RC7X LAZER (XENOCIDE) 7-STRING
// Matched to front, Floyd Rose macro, headstock-back, and full-back photos:
// - Millimeter-traced carved blade superstrat body with slender scythe treble
//   horn, sculpted back belly cut, rounded 4-bolt ergonomic heel, and solid
//   satin-matte black sides & back
// - 1024x1536 physical-mm Xenocide black-on-black laser-etched top with Sobel
//   3D relief normal map, halftone laser stippling, and satin-vs-matte roughness
// - Creamy blonde maple 7-string fretboard with Rusty Cooley black celestial
//   eclipse inlays (frets 12, 15, 17, 19, 21) and bass-edge side dots
// - Slanted direct-mount EMG 707 neck + straight EMG 707 bridge (single centered
//   U-notch mounting ear per side, champagne-silver corner EMG logo)
// - All-black recessed Original Floyd Rose 7-string with contoured baseplate,
//   externally-threaded hollow arm collar, 7 sculpted multi-part saddles,
//   long black string-lock bolts, angled fine-tuner arch & 7 glossy thumbscrews
// - Glossy black dome volume knob, direct-mount angled 3-way blade switch
// - 7-in-line carved black Dean headstock, natural maple back with winged DCR
//   Dean Custom Run crest & CE/RoHS factory stamp, 7 black Grover Rotomatics
// - Solid satin-black back: 4 recessed black heel bolts, glossy black tremolo
//   cover with 2 open vertical spring slots & visible 3D chrome springs, and
//   5-sided glossy control cover with integrated matte-black 9V battery box
// ============================================================================

const BODY_THICK = 0.043
const BODY_RIM_RADIUS = 0.0028
const NUT_W = 0.048
const FB_END_W = 0.067
const FB_BASE_Z = 0.0052
const FRET_LIFT = 0.0006
const FRET_RADIUS = 0.0009

const {
  bridgeY: BRIDGE_Y,
  nutY: NUT_Y,
  fbEndY: FB_END_Y,
  fretY,
  neckWidthAtY,
  fbSurfaceZ
} = createScaleMetrics({
  scale: 0.648,
  bridgeY: -0.158,
  nutW: NUT_W,
  fbEndW: FB_END_W,
  frets: 24,
  fbEndMargin: 0.0075,
  radius: 0.400,
  fbBaseZ: FB_BASE_Z,
  fbCrown: 0.0019
})

// ============================================================================
// 1. EXACT PHOTO-MEASURED DEAN RC7X BODY SILHOUETTE & CARVE FUNCTIONS
// ============================================================================

const RC7X_OUTLINE_MM = [
  // Sculpted rounded bolt-on neck heel (hidden under maple fretboard on front;
  // forms the exact rounded black heel tongue behind the neck on the back!)
  [-32.5,  37.0],
  [-29.5,  46.5],
  [-18.0,  51.5],
  [  0.0,  52.5],
  [ 18.0,  50.5],
  [ 26.0,  42.0],
  [ 28.5,  25.0],
  [ 29.0,   7.0],
  [ 32.0,  -6.0],
  // Deep treble cutaway sweeping gracefully into the slender scythe treble horn
  [ 41.5, -17.5],
  [ 56.0, -24.5],
  [ 74.0, -22.5],
  [ 90.0, -12.0],
  [102.5,   6.0],
  [110.0,  26.0],
  [114.5,  39.0],
  [117.8,  50.0], // Razor-sharp smooth treble horn tip
  [120.8,  51.0],
  [122.6,  44.0],
  [120.0,  22.0],
  [114.5,  -6.0],
  [106.5, -36.0],
  [100.5, -58.0], // Sleek treble waist
  [100.5, -76.0],
  [106.5, -96.0],
  [119.0, -128.0],
  [131.5, -162.0],
  [138.5, -195.0],
  [140.0, -218.0], // Lower treble bout
  [136.5, -242.0],
  [127.0, -262.0],
  [110.0, -279.0],
  [ 86.0, -291.0],
  [ 52.0, -297.5],
  [  0.0, -298.5], // Gently flattened rounded lower butt
  [-52.0, -296.5],
  [-86.0, -289.0],
  [-110.0, -275.5],
  [-126.5, -255.5],
  [-135.5, -231.5],
  [-137.5, -206.0], // Lower bass bout
  [-133.5, -176.0],
  [-122.0, -142.0],
  [-105.0, -106.0],
  [ -91.0,  -74.0],
  [ -87.5,  -54.0], // Pinched bass waist
  [ -92.5,  -30.0],
  [-104.5,    5.0],
  [-116.5,   42.0],
  [-123.0,   74.0],
  [-124.0,   96.0],
  [-119.5,  114.0],
  [-111.5,  126.5], // Sleek inward-curving upper bass horn tip
  [-103.5,  128.5],
  [ -98.5,  121.5],
  [ -96.5,  105.0],
  [ -89.0,   80.0],
  [ -75.0,   56.0],
  [ -58.0,   39.0],
  [ -43.0,   33.0], // Smooth U-cutaway straight into bass edge of fretboard
  [ -35.5,   34.5]
]

// Subtle front forearm contour on the lower-bass edge (catches soft sheen like photo 1 & 2)
function rc7xFrontDrop(x, y) {
  const d = -0.68 * x - 0.73 * y - 0.212
  return armPlane(d, 0.036, 0.095)
}

// Prominent ergonomic belly cut on upper-bass back + subtle sculpted treble heel contour (photo 4)
function rc7xBackLift(x, y) {
  const bellyDist = -x - 0.036 - 4.3 * (y + 0.098) ** 2
  const belly = 0.0145 * T.MathUtils.smoothstep(bellyDist, 0, 0.098)
  const heel = 0.0042 * T.MathUtils.smoothstep(y, -0.025, 0.045) *
    T.MathUtils.smoothstep(x, 0.006, 0.038) * (1 - T.MathUtils.smoothstep(x, 0.038, 0.070))
  return belly + heel
}

function rc7xBackSurfaceZ(x, y) {
  return rc7xBackLift(x, y) - BODY_THICK
}

// ============================================================================
// 2. 1024x1536 XENOCIDE BLACK-ON-BLACK LASER-ETCHED TOP PBR TEXTURES
//    (Physical-mm mapped: smooth satin-black raised armor lands vs deep matte
//     charred laser-etched recesses with fine halftone raster stippling!)
// ============================================================================

function createXenocideLaserTextures(minXMm, maxXMm, minYMm, maxYMm) {
  const w = 1024, h = 1536
  const spanX = maxXMm - minXMm
  const spanY = maxYMm - minYMm
  const pxPerMmX = w / spanX
  const pxPerMmY = h / spanY

  const dCanvas = document.createElement('canvas')
  dCanvas.width = w; dCanvas.height = h
  const ctx = dCanvas.getContext('2d')

  const hCanvas = document.createElement('canvas')
  hCanvas.width = w; hCanvas.height = h
  const hCtx = hCanvas.getContext('2d')

  const rCanvas = document.createElement('canvas')
  rCanvas.width = w; rCanvas.height = h
  const rCtx = rCanvas.getContext('2d')

  const rand = mulberry32(707150)

  // Map body physical mm (+X right, +Y toward neck) -> canvas (+X right, +Y down)
  const mmY = y => maxYMm - y
  function withMm(c, fn) {
    c.save()
    c.scale(pxPerMmX, pxPerMmY)
    c.translate(-minXMm, 0)
    fn(c)
    c.restore()
  }

  // Base un-etched surface: pure dead-neutral satin charcoal-black painted wood
  // (Zero blue tint! Smooth satin roughness ~0.44 catches soft broad grey sheen like Image 1 & 2!)
  const bgGrad = ctx.createLinearGradient(0, 0, w, h)
  bgGrad.addColorStop(0.0, '#2a2b2d')
  bgGrad.addColorStop(0.42, '#303134')
  bgGrad.addColorStop(0.76, '#28292b')
  bgGrad.addColorStop(1.0, '#232426')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, w, h)

  hCtx.fillStyle = '#dcdcdc'
  hCtx.fillRect(0, 0, w, h)

  rCtx.fillStyle = '#707070' // ~0.44 smooth satin-matte sheen on raised un-etched black wood
  rCtx.fillRect(0, 0, w, h)

  // Subtle horizontal laser-raster & wood-grain micro-texture across top
  for (let y = 0; y < h; y += 2) {
    const delta = (rand() - 0.5) * 9
    ctx.fillStyle = delta > 0 ? `rgba(255,255,255,${delta * 0.0024})` : `rgba(0,0,0,${-delta * 0.0032})`
    ctx.fillRect(0, y, w, 1.2)
  }

  // Etch helpers: strong dark-charred matte albedo & roughness contrast + dry wood-engraved relief!
  function etchStroke(drawFn, widthMm = 1.4, depth = 0.85) {
    withMm(ctx, c => {
      c.strokeStyle = `rgba(7, 8, 9, ${Math.min(0.96, depth * 0.95)})`
      c.lineWidth = widthMm
      c.lineCap = 'round'
      c.lineJoin = 'round'
      drawFn(c)
      c.stroke()
    })
    withMm(hCtx, c => {
      const hv = Math.max(36, Math.round(220 - depth * 165))
      c.strokeStyle = `rgb(${hv},${hv},${hv})`
      c.lineWidth = widthMm * 1.1
      c.lineCap = 'round'
      c.lineJoin = 'round'
      drawFn(c)
      c.stroke()
    })
    withMm(rCtx, c => {
      const rv = Math.min(248, Math.round(112 + depth * 134))
      c.strokeStyle = `rgb(${rv},${rv},${rv})`
      c.lineWidth = widthMm * 1.15
      c.lineCap = 'round'
      c.lineJoin = 'round'
      drawFn(c)
      c.stroke()
    })
  }

  function etchFill(drawFn, depth = 0.72) {
    withMm(ctx, c => {
      c.fillStyle = `rgba(8, 9, 10, ${Math.min(0.95, depth * 0.92)})`
      drawFn(c)
      c.fill()
    })
    withMm(hCtx, c => {
      const hv = Math.max(40, Math.round(220 - depth * 158))
      c.fillStyle = `rgb(${hv},${hv},${hv})`
      drawFn(c)
      c.fill()
    })
    withMm(rCtx, c => {
      const rv = Math.min(246, Math.round(112 + depth * 130))
      c.fillStyle = `rgb(${rv},${rv},${rv})`
      drawFn(c)
      c.fill()
    })
  }

  function raiseFill(drawFn, heightVal = 222, gloss = 0.44, tint = '#2d2e31') {
    withMm(ctx, c => {
      c.fillStyle = tint
      drawFn(c)
      c.fill()
    })
    withMm(hCtx, c => {
      c.fillStyle = `rgb(${heightVal},${heightVal},${heightVal})`
      drawFn(c)
      c.fill()
    })
    withMm(rCtx, c => {
      const rv = Math.round(gloss * 255)
      c.fillStyle = `rgb(${rv},${rv},${rv})`
      drawFn(c)
      c.fill()
    })
  }

  function raiseStroke(drawFn, widthMm = 1.6, heightVal = 222, gloss = 0.44, tint = '#2d2e31') {
    withMm(ctx, c => {
      c.strokeStyle = tint
      c.lineWidth = widthMm
      c.lineCap = 'round'
      c.lineJoin = 'round'
      drawFn(c)
      c.stroke()
    })
    withMm(hCtx, c => {
      c.strokeStyle = `rgb(${heightVal},${heightVal},${heightVal})`
      c.lineWidth = widthMm
      c.lineCap = 'round'
      c.lineJoin = 'round'
      drawFn(c)
      c.stroke()
    })
    withMm(rCtx, c => {
      const rv = Math.round(gloss * 255)
      c.strokeStyle = `rgb(${rv},${rv},${rv})`
      c.lineWidth = widthMm
      c.lineCap = 'round'
      c.lineJoin = 'round'
      drawFn(c)
      c.stroke()
    })
  }

  // Laser halftone / raster stipple dots (signature macro detail visible in Image 2!)
  function etchStippleCloud(cx, cy, rx, ry, count, dotR = 0.52, depth = 0.78) {
    const pts = []
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2
      const r = Math.sqrt(rand())
      pts.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, dotR * (0.65 + rand() * 0.75)])
    }
    const drawDots = c => {
      c.beginPath()
      for (const [px, py, dr] of pts) {
        c.moveTo(px + dr, mmY(py))
        c.arc(px, mmY(py), dr, 0, Math.PI * 2)
      }
    }
    etchFill(drawDots, depth)
  }

  // Helper: cubic bezier point & tangent in mm
  function evalCubic(pts, t) {
    const u = 1 - t
    const x = u*u*u*pts[0][0] + 3*u*u*t*pts[1][0] + 3*u*t*t*pts[2][0] + t*t*t*pts[3][0]
    const y = u*u*u*pts[0][1] + 3*u*u*t*pts[1][1] + 3*u*t*t*pts[2][1] + t*t*t*pts[3][1]
    return [x, y]
  }

  // --------------------------------------------------------------------------
  // LAYER 1: CENTRAL FLARING BIOMECHANICAL RIB-ARCH & DEEP CONDUIT TROUGH
  //          (Darkly etched mechanical interior behind pickups & horns!)
  // --------------------------------------------------------------------------
  etchFill(c => {
    c.beginPath()
    c.moveTo(-70, mmY(38))
    c.quadraticCurveTo(-56, mmY(-75), -58, mmY(-215))
    c.lineTo(58, mmY(-215))
    c.quadraticCurveTo(60, mmY(-75), 68, mmY(-22))
    c.lineTo(35, mmY(46))
    c.lineTo(-35, mmY(48))
    c.closePath()
  }, 0.56)

  // Sweeping ribbed biomechanical conduits flaring upward from under bridge toward both cutaways
  const centralRibs = [
    [[-46, -210], [-66, -135], [-74, -55], [-66,  34]],
    [[-34, -205], [-52, -125], [-58, -42], [-48,  38]],
    [[ 46, -210], [ 66, -135], [ 72, -55], [ 62, -16]],
    [[ 34, -205], [ 52, -125], [ 56, -48], [ 46, -10]],
    [[-58, -195], [-82, -110], [-92, -25], [-92,  65]],
    [[ 58, -195], [ 84, -105], [ 96, -30], [108,  26]]
  ]
  for (const pts of centralRibs) {
    // Raised smooth satin biomechanical conduit tube bordered by deep etched grooves!
    etchStroke(c => {
      c.beginPath()
      c.moveTo(pts[0][0], mmY(pts[0][1]))
      c.bezierCurveTo(pts[1][0], mmY(pts[1][1]), pts[2][0], mmY(pts[2][1]), pts[3][0], mmY(pts[3][1]))
    }, 6.2, 0.84)
    raiseStroke(c => {
      c.beginPath()
      c.moveTo(pts[0][0], mmY(pts[0][1]))
      c.bezierCurveTo(pts[1][0], mmY(pts[1][1]), pts[2][0], mmY(pts[2][1]), pts[3][0], mmY(pts[3][1]))
    }, 3.0, 228, 0.32, '#24282f')
    // Corrugated transverse rib notches across the conduit
    for (let s = 1; s < 26; s++) {
      const t = s / 26
      const [px, py] = evalCubic(pts, t)
      const [px2, py2] = evalCubic(pts, Math.min(1, t + 0.015))
      const ang = Math.atan2(py2 - py, px2 - px) + Math.PI / 2
      const nx = Math.cos(ang) * 3.8, ny = Math.sin(ang) * 3.8
      etchStroke(c => {
        c.beginPath()
        c.moveTo(px - nx, mmY(py - ny))
        c.lineTo(px + nx, mmY(py + ny))
      }, 0.95, 0.76)
    }
  }

  // --------------------------------------------------------------------------
  // LAYER 2: DIAGONAL STRUCTURAL ARMOR TRUSS / GRID PANELS (Image 1 & Image 2!)
  //          (Broad smooth raised satin-black slabs separated by crisp recessed
  //           architectural channels fanning below the Floyd Rose & knob!)
  // --------------------------------------------------------------------------
  function drawTrussFan(sideSign) {
    // Fanning structural beam rails angling down-outward across the lower bouts
    const originX = sideSign * 26, originY = -205
    for (let k = 0; k < 5; k++) {
      const ang = sideSign > 0 ? (-1.18 + k * 0.17) : (-Math.PI + 1.18 - k * 0.17)
      const len = 108 + (k % 2) * 18
      const x1 = originX + Math.cos(ang) * 14
      const y1 = originY + Math.sin(ang) * 14
      const x2 = originX + Math.cos(ang) * len
      const y2 = originY + Math.sin(ang) * len
      etchStroke(c => {
        c.beginPath(); c.moveTo(x1, mmY(y1)); c.lineTo(x2, mmY(y2))
      }, 2.4, 0.86)
      // Secondary parallel fine score line for stepped machined bevel look
      const px = -Math.sin(ang) * 4.2, py = Math.cos(ang) * 4.2
      etchStroke(c => {
        c.beginPath(); c.moveTo(x1 + px, mmY(y1 + py)); c.lineTo(x2 + px, mmY(y2 + py))
      }, 1.05, 0.72)
    }
    // Cross-bracing ladder rungs between the fanning rails (matches Image 2 top-left!)
    for (let r = 28; r <= 96; r += 13) {
      const a0 = sideSign > 0 ? -1.20 : (-Math.PI + 0.52)
      const a1 = sideSign > 0 ? -0.48 : (-Math.PI + 1.20)
      etchStroke(c => {
        c.beginPath()
        c.arc(originX, mmY(originY), r, -a1, -a0)
      }, 1.65, 0.78)
    }
  }
  drawTrussFan(1)
  drawTrussFan(-1)

  // --------------------------------------------------------------------------
  // LAYER 3: BOTTOM-CENTER GOTHIC-BIOMECHANICAL TEMPLE / ALTAR CREST
  //          (Directly below the Floyd Rose cavity: twin flaring vertical
  //           columns + ornate carved central crest visible in Image 1 & 2!)
  // --------------------------------------------------------------------------
  {
    const cx = 0, cy = -256
    // Recessed central altar panel
    etchFill(c => {
      c.beginPath()
      c.moveTo(-40, mmY(-212))
      c.lineTo( 40, mmY(-212))
      c.lineTo( 56, mmY(-302))
      c.lineTo(-56, mmY(-302))
      c.closePath()
    }, 0.44)

    // Twin bold structural vertical-flaring buttress columns on left & right of altar
    for (const s of [-1, 1]) {
      for (const off of [0, 7, 13]) {
        const xTop = s * (34 + off * 0.65)
        const xBot = s * (42 + off * 0.92)
        etchStroke(c => {
          c.beginPath(); c.moveTo(xTop, mmY(-212)); c.lineTo(xBot, mmY(-302))
        }, off === 0 ? 2.6 : 1.35, 0.88)
      }
      // Stepped horizontal masonry/machinery rungs inside each twin column
      for (let y = -220; y >= -296; y -= 7.5) {
        const frac = (-212 - y) / 90
        const x0 = s * (34 + frac * 8)
        const x1 = s * (44 + frac * 12)
        etchStroke(c => {
          c.beginPath(); c.moveTo(x0, mmY(y)); c.lineTo(x1, mmY(y))
        }, 1.2, 0.78)
      }
    }

    // Ornate symmetrical central biomechanical mask / gothic arch crest
    for (const r of [24, 18.5, 11.5]) {
      etchStroke(c => { c.beginPath(); c.arc(cx, mmY(cy), r, 0, Math.PI * 2) }, r === 24 ? 2.6 : 1.5, 0.88)
    }
    raiseFill(c => { c.beginPath(); c.arc(cx, mmY(cy), 14.5, 0, Math.PI * 2) }, 230, 0.31, '#252930')
    etchFill(c => {
      c.beginPath()
      c.arc(cx, mmY(cy + 2), 9.2, 0, Math.PI * 2)
    }, 0.84)
    raiseFill(c => {
      c.beginPath()
      c.arc(cx, mmY(cy + 4), 5.2, 0, Math.PI * 2)
    }, 234, 0.29, '#272b32')
    // Flanking curved skeletal horns & vertical ribs in the bottom crest
    for (const s of [-1, 1]) {
      etchStroke(c => {
        c.beginPath()
        c.moveTo(s * 8, mmY(cy + 22))
        c.bezierCurveTo(s * 26, mmY(cy + 14), s * 32, mmY(cy - 8), s * 18, mmY(cy - 26))
        c.moveTo(s * 14, mmY(cy + 28))
        c.bezierCurveTo(s * 34, mmY(cy + 16), s * 38, mmY(cy - 14), s * 28, mmY(cy - 34))
      }, 2.1, 0.86)
    }
    etchStippleCloud(cx, cy, 34, 34, 240, 0.55, 0.76)
  }

  // --------------------------------------------------------------------------
  // LAYER 4: ORGANIC BIOMECHANICAL FLANK RIBS & SLASH-SLATS (Image 1 & 2!)
  //          (Irregular hand-etched widths & organic spacing rather than rigid CAD treads!)
  // --------------------------------------------------------------------------
  function drawFlankRibLadder(pts, sideSign, count, ribWidth, seedOff) {
    const rFlank = mulberry32(707800 + seedOff)
    // Broad soft recessed dark spine groove backing the ribs
    etchStroke(c => {
      c.beginPath()
      c.moveTo(pts[0][0], mmY(pts[0][1]))
      c.bezierCurveTo(pts[1][0], mmY(pts[1][1]), pts[2][0], mmY(pts[2][1]), pts[3][0], mmY(pts[3][1]))
    }, 8.0, 0.52)

    for (let i = 0; i < count; i++) {
      const t = (i + (rFlank() - 0.5) * 0.25) / (count - 1)
      const tc = Math.max(0, Math.min(1, t))
      const [px, py] = evalCubic(pts, tc)
      const [px2, py2] = evalCubic(pts, Math.min(1, tc + 0.02))
      const ang = Math.atan2(py2 - py, px2 - px) + (rFlank() - 0.5) * 0.14
      const nx = -Math.sin(ang) * sideSign
      const ny = Math.cos(ang) * sideSign
      const len = ribWidth * (0.62 + Math.sin(tc * Math.PI) * 0.45 + rFlank() * 0.28)
      const grooveW = 1.4 + rFlank() * 1.7

      const x1 = px - nx * (len * 0.35), y1 = py - ny * (len * 0.35)
      const x2 = px + nx * (len * 0.88), y2 = py + ny * (len * 0.88)
      const mx = (x1 + x2) * 0.5 + Math.cos(ang) * (1.8 + rFlank() * 2.4)
      const my = (y1 + y2) * 0.5 + Math.sin(ang) * (1.8 + rFlank() * 2.4)

      // Carve dark organic clefts between broad smooth satin-black raised rib plates!
      etchStroke(c => {
        c.beginPath(); c.moveTo(x1, mmY(y1)); c.quadraticCurveTo(mx, mmY(my), x2, mmY(y2))
      }, grooveW, 0.86)
      // Occasional secondary fine parallel laser score
      if (rFlank() > 0.45) {
        const ox = Math.cos(ang) * 2.2, oy = Math.sin(ang) * 2.2
        etchStroke(c => {
          c.beginPath(); c.moveTo(x1 + ox, mmY(y1 + oy)); c.quadraticCurveTo(mx + ox, mmY(my + oy), x2 + ox, mmY(y2 + oy))
        }, 0.85, 0.72)
      }
    }
  }

  // Left (bass) waist & upper-flank biomechanical rib column (matches Image 1 left waist!)
  drawFlankRibLadder([[-108, -145], [-86, -78], [-86, -15], [-108, 72]], -1, 24, 24, 1)
  // Upper bass horn dramatic jagged slash-ribs (matches Image 1 upper-left horn!)
  for (let i = 0; i < 10; i++) {
    const y0 = 44 + i * 8.2
    const x0 = -125 + Math.max(0, (y0 - 95) * 0.45)
    const x1 = -82 - Math.max(0, (y0 - 85) * 0.35)
    etchStroke(c => {
      c.beginPath()
      c.moveTo(x0, mmY(y0 + 11))
      c.quadraticCurveTo((x0 + x1) * 0.5, mmY(y0 + 2), x1, mmY(y0 - 6))
    }, 2.4 + (i % 3) * 0.8, 0.88)
  }

  // Right (treble) waist segmented rib notches (matches Image 1 right waist!)
  drawFlankRibLadder([[114, -145], [96, -82], [96, -34], [110, 12]], 1, 19, 20, 2)
  // Sleek diagonal blade-slashes climbing the razor-sharp treble horn
  for (let i = 0; i < 8; i++) {
    const y0 = -15 + i * 8.0
    const x0 = 92 + i * 3.0
    const x1 = 123
    etchStroke(c => {
      c.beginPath()
      c.moveTo(x0, mmY(y0 - 4))
      c.quadraticCurveTo((x0 + x1) * 0.5, mmY(y0 + 4), x1, mmY(y0 + 14))
    }, 2.0 + (i % 2) * 0.8, 0.86)
  }

  // --------------------------------------------------------------------------
  // LAYER 5: CHUNKY FRACTURED ORGANIC CARAPACE / BONE-STONE MOSAIC CLUSTERS
  //          (Cracked smooth satin-black plates separated by dark laser grooves!)
  // --------------------------------------------------------------------------
  function drawCarapaceCluster(centerPts, radiusMm, seedOffset) {
    const rLocal = mulberry32(707500 + seedOffset)
    for (const [cx, cy, spread] of centerPts) {
      const cells = Math.round(spread * 0.78)
      for (let k = 0; k < cells; k++) {
        const a = rLocal() * Math.PI * 2
        const dist = Math.sqrt(rLocal()) * spread
        const px = cx + Math.cos(a) * dist
        const py = cy + Math.sin(a) * dist * 1.15
        const cr = radiusMm * (0.58 + rLocal() * 0.90)
        const sides = 5 + Math.floor(rLocal() * 3)
        const verts = []
        for (let v = 0; v < sides; v++) {
          const va = (v / sides) * Math.PI * 2 + (rLocal() - 0.5) * 0.35
          const vr = cr * (0.68 + rLocal() * 0.45)
          verts.push([px + Math.cos(va) * vr, py + Math.sin(va) * vr * 0.84])
        }
        const tracePoly = c => {
          c.beginPath()
          c.moveTo(verts[0][0], mmY(verts[0][1]))
          for (let v = 1; v < verts.length; v++) c.lineTo(verts[v][0], mmY(verts[v][1]))
          c.closePath()
        }
        etchStroke(tracePoly, 2.0, 0.90)
        raiseFill(tracePoly, 224, 0.43, '#2d2f32')
        if (cr > radiusMm * 0.88) {
          etchStroke(c => {
            c.beginPath()
            c.moveTo(px - cr * 0.38, mmY(py - cr * 0.18))
            c.lineTo(px + cr * 0.34, mmY(py + cr * 0.22))
          }, 0.7, 0.70)
        }
      }
      etchStippleCloud(cx, cy, spread * 1.05, spread * 1.15, Math.round(spread * 6), 0.48, 0.76)
    }
  }
  drawCarapaceCluster([
    [-116, -162, 22],
    [-124, -198, 25],
    [-116, -238, 24],
    [ -98, -264, 18]
  ], 6.6, 11)
  drawCarapaceCluster([
    [118, -168, 20],
    [126, -204, 24],
    [118, -242, 22]
  ], 6.4, 29)

  // --------------------------------------------------------------------------
  // LAYER 6: ORGANIC ETCHED MEDALLIONS & VOLUME KNOB HALO (Image 1 & Image 2!)
  // --------------------------------------------------------------------------
  function drawBiotechRing(mx, my, outerR, { innerCore = true, crossBlades = false } = {}) {
    etchStippleCloud(mx, my, outerR * 1.18, outerR * 1.18, Math.round(outerR * 9), 0.46, 0.74)
    etchStroke(c => { c.beginPath(); c.arc(mx, mmY(my), outerR, 0, Math.PI * 2) }, 2.1, 0.88)
    etchStroke(c => { c.beginPath(); c.arc(mx, mmY(my), outerR * 0.78, 0, Math.PI * 2) }, 1.5, 0.84)
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2 + 0.18
      const r0 = k % 3 === 0 ? outerR * 0.56 : outerR * 0.78
      const r1 = outerR * 1.04
      etchStroke(c => {
        c.beginPath()
        c.moveTo(mx + Math.cos(a) * r0, mmY(my + Math.sin(a) * r0))
        c.lineTo(mx + Math.cos(a) * r1, mmY(my + Math.sin(a) * r1))
      }, k % 3 === 0 ? 1.4 : 0.85, 0.80)
    }
    if (innerCore) {
      etchFill(c => { c.beginPath(); c.arc(mx, mmY(my), outerR * 0.58, 0, Math.PI * 2) }, 0.62)
      raiseFill(c => { c.beginPath(); c.arc(mx, mmY(my), outerR * 0.36, 0, Math.PI * 2) }, 223, 0.44, '#2d2f32')
      etchFill(c => { c.beginPath(); c.arc(mx + outerR * 0.1, mmY(my - outerR * 0.08), outerR * 0.17, 0, Math.PI * 2) }, 0.86)
    }
    if (crossBlades) {
      for (const a of [0.62, -0.82]) {
        etchStroke(c => {
          c.beginPath()
          c.moveTo(mx - Math.cos(a) * outerR * 1.75, mmY(my - Math.sin(a) * outerR * 1.75))
          c.lineTo(mx + Math.cos(a) * outerR * 1.75, mmY(my + Math.sin(a) * outerR * 1.75))
        }, 2.0, 0.84)
      }
    }
  }

  // 1) Subtle organic concentric circular halo directly around the Volume Knob (Image 1 & 2!)
  //    Broad smooth satin-black raised flat pad around the knob & switch with crisp etched double arc!
  raiseFill(c => { c.beginPath(); c.arc(72.5, mmY(-151.5), 25.0, 0, Math.PI * 2) }, 223, 0.43, '#2d2f32')
  etchStippleCloud(72.5, -151.5, 29.0, 29.0, 260, 0.44, 0.72)
  raiseFill(c => { c.beginPath(); c.arc(72.5, mmY(-151.5), 18.8, 0, Math.PI * 2) }, 224, 0.43, '#2e3033')
  etchStroke(c => { c.beginPath(); c.arc(72.5, mmY(-151.5), 25.5, 0, Math.PI * 2) }, 2.0, 0.88)
  etchStroke(c => { c.beginPath(); c.arc(72.5, mmY(-151.5), 20.5, Math.PI * 0.15, Math.PI * 1.65) }, 1.2, 0.82)

  // Clean smooth satin-black landing right around the 3-way switch slot (matches Image 2!)
  raiseFill(c => { c.beginPath(); c.ellipse(100.0, mmY(-139.5), 9.0, 23.0, -0.39, 0, Math.PI * 2) }, 223, 0.43, '#2d2f32')
  etchStippleCloud(100.0, -139.5, 13.0, 26.0, 140, 0.42, 0.65)

  // 2) Lower-left biomechanical circular eye/medallion at (-74, -222) (Image 1!)
  drawBiotechRing(-74.0, -222.0, 24.5, { innerCore: true, crossBlades: true })

  // 3) Upper-right mechanical joint ring above knob & switch at (76, -104) (Image 1 & 2!)
  drawBiotechRing(76.0, -104.0, 14.0, { innerCore: true })

  // 4) Upper-left smaller circular port near neck pickup bass flank at (-68, -14) (Image 1!)
  drawBiotechRing(-68.0, -14.0, 11.5, { innerCore: true })

  // --------------------------------------------------------------------------
  // LAYER 7: FINE LASER HALFTONE STIPPLING & MICRO-ENGRAVING FILIGREE (Image 2!)
  // --------------------------------------------------------------------------
  for (let i = 0; i < 1400; i++) {
    const px = minXMm + rand() * spanX
    const py = minYMm + rand() * spanY
    const dr = 0.28 + rand() * 0.46
    etchFill(c => {
      c.beginPath(); c.arc(px, mmY(py), dr, 0, Math.PI * 2)
    }, 0.50 + rand() * 0.36)
  }

  for (let i = 0; i < 360; i++) {
    const x = minXMm + rand() * spanX
    const y = minYMm + rand() * spanY
    const len = 3.0 + rand() * 11.0
    const ang = (rand() > 0.5 ? 0.58 : -0.62) + (rand() - 0.5) * 0.32
    etchStroke(c => {
      c.beginPath()
      c.moveTo(x, mmY(y))
      c.lineTo(x + Math.cos(ang) * len, mmY(y + Math.sin(ang) * len))
    }, 0.50 + rand() * 0.50, 0.40 + rand() * 0.34)
  }

  // Gently soften the height map by 0.8px so engraved walls read as crisp dry laser-etched wood
  // rather than sparkly glossy plastic bevel edges!
  const hSoft = document.createElement('canvas')
  hSoft.width = w; hSoft.height = h
  const hsCtx = hSoft.getContext('2d')
  hsCtx.filter = 'blur(0.85px)'
  hsCtx.drawImage(hCanvas, 0, 0)

  const map = new T.CanvasTexture(dCanvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8

  const normalMap = heightCanvasToNormalTexture(hSoft, 1.65, false)

  const roughnessMap = new T.CanvasTexture(rCanvas)
  roughnessMap.anisotropy = 8

  return { map, normalMap, roughnessMap }
}

// ============================================================================
// 3. RUSTY COOLEY CREAMY BLONDE MAPLE FRETBOARD & CELESTIAL ECLIPSE INLAYS
//    (Matched closely to Image 1: frets 12, 15, 17, 19, 21!)
// ============================================================================

function createCooleyFretboardTexture() {
  const w = 1024, h = 2048
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  const rand = mulberry32(70724)

  // Creamy natural pale blonde quartersawn maple (matches Image 1!)
  const grad = ctx.createLinearGradient(0, 0, w, 0)
  grad.addColorStop(0.0, '#ead4ac')
  grad.addColorStop(0.5, '#f2e0bc')
  grad.addColorStop(1.0, '#e6ce9f')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  // Fine natural warm-amber maple wood grain streaks & subtle cathedral waves
  for (let i = 0; i < 380; i++) {
    const x = rand() * w
    ctx.strokeStyle = rand() > 0.42
      ? `rgba(174, 134, 82, ${0.06 + rand() * 0.14})`
      : `rgba(255, 248, 232, ${0.07 + rand() * 0.11})`
    ctx.lineWidth = 1.2 + rand() * 4.2
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + (rand() - 0.5) * 28, h * 0.33, x + (rand() - 0.5) * 28, h * 0.66, x, h)
    ctx.stroke()
  }

  // Convert fret world Y -> canvas Y (UV.y = 0 at FB_END_Y -> canvas bottom h; UV.y = 1 at NUT_Y -> top 0)
  const yToCanvas = wy => (1 - (wy - FB_END_Y) / (NUT_Y - FB_END_Y)) * h
  const fretMidCanvas = n => yToCanvas((fretY(n - 1) + fretY(n)) * 0.5)

  ctx.fillStyle = '#0f1014'
  ctx.strokeStyle = '#0f1014'
  ctx.lineCap = 'round'

  const cx = w * 0.5
  const drawInlay = (fretNum, fn) => {
    const cy = fretMidCanvas(fretNum)
    const widthMm = neckWidthAtY((fretY(fretNum - 1) + fretY(fretNum)) * 0.5) * 1000
    const pxPerMmX = w / widthMm
    const pxPerMmY = h / ((NUT_Y - FB_END_Y) * 1000)
    const sy = pxPerMmY / pxPerMmX
    ctx.save()
    ctx.translate(cx, cy)
    ctx.scale(1, sy)
    fn(ctx)
    ctx.restore()
  }

  // FRET 12: Iconic giant black spiked sun / eclipse wheel (bottom rim visible at top of Image 1!)
  drawInlay(12, c => {
    const R = w * 0.255
    c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.lineWidth = 24; c.stroke()
    c.beginPath(); c.arc(0, 0, R * 0.56, 0, Math.PI * 2); c.lineWidth = 15; c.stroke()
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2
      const a1 = a - 0.16, a2 = a + 0.16
      c.beginPath()
      c.moveTo(Math.cos(a1) * (R - 2), Math.sin(a1) * (R - 2))
      c.lineTo(Math.cos(a) * (R + 66), Math.sin(a) * (R + 66))
      c.lineTo(Math.cos(a2) * (R - 2), Math.sin(a2) * (R - 2))
      c.closePath()
      c.fill()
    }
    c.beginPath()
    c.arc(0, 22, R * 0.42, Math.PI * 0.10, Math.PI * 0.90)
    c.arc(0, -10, R * 0.36, Math.PI * 0.85, Math.PI * 0.15, true)
    c.closePath()
    c.fill()
  })

  // FRET 15 (exact match to Image 1!): ringed bullseye orb sitting cleanly on the apex
  // of a wide graceful downward black arc extending into fret 16!
  drawInlay(15, c => {
    // Wide downward-sweeping orbital arc spanning ~78% of fretboard width
    c.beginPath(); c.arc(0, 295, 420, Math.PI * 1.15, Math.PI * 1.85); c.lineWidth = 15; c.stroke()
    // Centered ringed bullseye orb perched cleanly on the apex of the wide arc
    c.fillStyle = '#f0ddb8'
    c.beginPath(); c.arc(0, -125, 74, 0, Math.PI * 2); c.fill()
    c.fillStyle = '#0f1014'
    c.beginPath(); c.arc(0, -125, 62, 0, Math.PI * 2); c.lineWidth = 22; c.stroke()
    c.beginPath(); c.arc(0, -125, 25, 0, Math.PI * 2); c.fill()
    // Small delicate crescent cap hugging neatly right above the orb
    c.beginPath(); c.arc(0, -125, 96, Math.PI * 1.24, Math.PI * 1.76); c.lineWidth = 9; c.stroke()
  })

  // FRET 17 (exact match to Image 1!): bold central black dot flanked left & right
  // by neat curved vertical crescent brackets `( • )`!
  drawInlay(17, c => {
    c.beginPath(); c.arc(0, 0, 44, 0, Math.PI * 2); c.fill()
    c.lineWidth = 16
    c.beginPath(); c.arc(0, 0, 92, Math.PI * 0.72, Math.PI * 1.28); c.stroke()
    c.beginPath(); c.arc(0, 0, 92, -Math.PI * 0.28, Math.PI * 0.28); c.stroke()
  })

  // FRET 19 (exact match to Image 1!): ringed bullseye dot with twin tapered swirling
  // galaxy/eclipse crescent tails!
  drawInlay(19, c => {
    c.beginPath(); c.arc(0, 0, 56, 0, Math.PI * 2); c.lineWidth = 18; c.stroke()
    c.beginPath(); c.arc(0, 0, 25, 0, Math.PI * 2); c.fill()
    // Left downward-sweeping tapered sickle tail
    c.beginPath()
    c.moveTo(-64, 8)
    c.quadraticCurveTo(-150, 26, -210, -28)
    c.quadraticCurveTo(-142, 68, -56, 36)
    c.closePath()
    c.fill()
    // Right upward-sweeping tapered sickle tail
    c.beginPath()
    c.moveTo(64, -8)
    c.quadraticCurveTo(150, -26, 210, 28)
    c.quadraticCurveTo(142, -68, 56, -36)
    c.closePath()
    c.fill()
  })

  // FRET 21 (exact match to Image 1!): bold black crescent moon arching across the fret
  // PLUS a crisp thin second concentric inner crescent arc right underneath it!
  drawInlay(21, c => {
    c.beginPath()
    c.arc(0, 140, 248, Math.PI * 1.15, Math.PI * 1.85)
    c.arc(0, 192, 238, Math.PI * 1.83, Math.PI * 1.17, true)
    c.closePath()
    c.fill()
    c.beginPath()
    c.arc(0, 198, 206, Math.PI * 1.19, Math.PI * 1.81)
    c.lineWidth = 12
    c.stroke()
  })

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// Direct-Mount Matte Charcoal EMG 707 Pickup Cover with crisp metallic champagne "EMG" logo!
function createEMG707CoverTexture() {
  const w = 512, h = 256
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')

  // Matte bead-blasted charcoal-black ABS base (matches Image 1 & 2!)
  ctx.fillStyle = '#1b1c21'
  ctx.fillRect(0, 0, w, h)

  const rand = mulberry32(70701)
  for (let i = 0; i < 3200; i++) {
    const v = 22 + Math.floor(rand() * 14)
    ctx.fillStyle = `rgb(${v},${v},${v + 2})`
    ctx.fillRect(rand() * w, rand() * h, 1.8, 1.8)
  }

  // Crisp metallic champagne-silver "EMG" corner logo (lower-right, matches Image 1 & 2!)
  ctx.fillStyle = 'rgba(218, 213, 196, 0.88)'
  ctx.font = 'italic 900 32px Arial, Helvetica, sans-serif'
  ctx.textAlign = 'right'
  ctx.fillText('EMG', w - 26, h - 22)

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// Subtle embossed vertical "Floyd Rose" script stamp along bass wing of baseplate (Image 1!)
function createFloydRoseWingDecal() {
  const w = 128, h = 512
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, w, h)
  ctx.save()
  ctx.translate(w * 0.5, h * 0.5)
  ctx.rotate(-Math.PI / 2)
  ctx.fillStyle = 'rgba(135, 142, 154, 0.42)'
  ctx.font = 'italic 700 44px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('Floyd Rose', 0, 0)
  ctx.restore()
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

// ============================================================================
// 4. DEAN RC7X 7-IN-LINE HEADSTOCK SILHOUETTE, CARVED BLACK FRONT & MAPLE BACK
//    (Back matched to Image 3: Winged DCR Dean Custom Run crest & CE/RoHS box!)
// ============================================================================

const RC7X_HEAD_THICK = 0.0145

function traceRC7XHeadOutlineMm(path) {
  path.moveTo(-23.8, 0.0)
  path.bezierCurveTo(-24.2, 15.0, -28.5, 27.2, -38.8, 37.5)
  path.lineTo(9.2, 232.0)
  path.bezierCurveTo(14.2, 217.5, 24.5, 203.0, 40.6, 195.0)
  path.bezierCurveTo(33.0, 152.0, 34.0, 108.0, 41.6, 71.5)
  path.bezierCurveTo(30.5, 51.5, 24.6, 26.0, 23.8, 0.0)
  path.closePath()
}

function buildRC7XHeadShape() {
  const sMm = new T.Shape()
  traceRC7XHeadOutlineMm(sMm)
  return new T.Shape(sMm.getPoints(32).map(p => new T.Vector2(p.x * 0.001, p.y * 0.001)))
}

function createRC7XHeadstockFaceTextures(minXMm, maxXMm, minYMm, maxYMm) {
  const w = 768, h = 2048
  const spanX = maxXMm - minXMm
  const spanY = maxYMm - minYMm
  const pxPerMmX = w / spanX
  const pxPerMmY = h / spanY

  const dCanvas = document.createElement('canvas')
  dCanvas.width = w; dCanvas.height = h
  const ctx = dCanvas.getContext('2d')

  const hCanvas = document.createElement('canvas')
  hCanvas.width = w; hCanvas.height = h
  const hCtx = hCanvas.getContext('2d')

  const rCanvas = document.createElement('canvas')
  rCanvas.width = w; rCanvas.height = h
  const rCtx = rCanvas.getContext('2d')

  const rand = mulberry32(707913)
  const mmY = y => maxYMm - y
  function withMm(c, fn) {
    c.save()
    c.scale(pxPerMmX, pxPerMmY)
    c.translate(-minXMm, 0)
    fn(c)
    c.restore()
  }

  const baseGrad = ctx.createLinearGradient(0, 0, w, h)
  baseGrad.addColorStop(0.0, '#212329')
  baseGrad.addColorStop(0.45, '#1d1f24')
  baseGrad.addColorStop(1.0, '#181a1f')
  ctx.fillStyle = baseGrad
  ctx.fillRect(0, 0, w, h)

  hCtx.fillStyle = '#e0e0e0'
  hCtx.fillRect(0, 0, w, h)
  rCtx.fillStyle = '#505050'
  rCtx.fillRect(0, 0, w, h)

  function traceCarvedInterior(c) {
    c.beginPath()
    c.moveTo(-21.2, mmY(2.5))
    c.bezierCurveTo(-21.6, mmY(15.5), -26.0, mmY(27.0), -35.6, mmY(37.8))
    c.lineTo(8.8, mmY(224.8))
    c.bezierCurveTo(13.8, mmY(212.2), 23.0, mmY(199.5), 36.0, mmY(192.4))
    c.bezierCurveTo(28.8, mmY(151.5), 29.8, mmY(108.5), 37.0, mmY(72.6))
    c.bezierCurveTo(27.2, mmY(52.5), 21.8, mmY(26.5), 21.2, mmY(2.5))
    c.closePath()
  }

  function carveStroke(drawFn, widthMm = 0.9, depth = 0.80) {
    withMm(ctx, c => {
      c.strokeStyle = `rgba(11, 12, 15, ${Math.min(0.95, depth * 0.92)})`
      c.lineWidth = widthMm; c.lineCap = 'round'; c.lineJoin = 'round'
      drawFn(c); c.stroke()
    })
    withMm(hCtx, c => {
      const hv = Math.max(20, Math.round(224 - depth * 185))
      c.strokeStyle = `rgb(${hv},${hv},${hv})`
      c.lineWidth = widthMm * 1.15; c.lineCap = 'round'; c.lineJoin = 'round'
      drawFn(c); c.stroke()
    })
    withMm(rCtx, c => {
      const rv = Math.min(242, Math.round(92 + depth * 145))
      c.strokeStyle = `rgb(${rv},${rv},${rv})`
      c.lineWidth = widthMm * 1.15; c.lineCap = 'round'; c.lineJoin = 'round'
      drawFn(c); c.stroke()
    })
  }

  function carveFill(drawFn, depth = 0.78) {
    withMm(ctx, c => {
      c.fillStyle = `rgba(11, 12, 15, ${Math.min(0.94, depth * 0.90)})`
      drawFn(c); c.fill()
    })
    withMm(hCtx, c => {
      const hv = Math.max(20, Math.round(224 - depth * 182))
      c.fillStyle = `rgb(${hv},${hv},${hv})`
      drawFn(c); c.fill()
    })
    withMm(rCtx, c => {
      const rv = Math.min(242, Math.round(92 + depth * 145))
      c.fillStyle = `rgb(${rv},${rv},${rv})`
      drawFn(c); c.fill()
    })
  }

  function raiseFill(drawFn, heightVal = 236, gloss = 0.30, tint = '#21242a') {
    withMm(ctx, c => { c.fillStyle = tint; drawFn(c); c.fill() })
    withMm(hCtx, c => { c.fillStyle = `rgb(${heightVal},${heightVal},${heightVal})`; drawFn(c); c.fill() })
    withMm(rCtx, c => { const rv = Math.round(gloss * 255); c.fillStyle = `rgb(${rv},${rv},${rv})`; drawFn(c); c.fill() })
  }

  function raiseStroke(drawFn, widthMm = 1.0, heightVal = 234, gloss = 0.31, tint = '#22252b') {
    withMm(ctx, c => { c.strokeStyle = tint; c.lineWidth = widthMm; c.lineCap = 'round'; c.lineJoin = 'round'; drawFn(c); c.stroke() })
    withMm(hCtx, c => { c.strokeStyle = `rgb(${heightVal},${heightVal},${heightVal})`; c.lineWidth = widthMm; c.lineCap = 'round'; c.lineJoin = 'round'; drawFn(c); c.stroke() })
    withMm(rCtx, c => { const rv = Math.round(gloss * 255); c.strokeStyle = `rgb(${rv},${rv},${rv})`; c.lineWidth = widthMm; c.lineCap = 'round'; c.lineJoin = 'round'; drawFn(c); c.stroke() })
  }

  const clipAll = fn => {
    for (const c of [ctx, hCtx, rCtx]) {
      c.save(); c.save()
      c.scale(pxPerMmX, pxPerMmY); c.translate(-minXMm, 0)
      traceCarvedInterior(c); c.restore(); c.clip()
    }
    fn()
    for (const c of [ctx, hCtx, rCtx]) c.restore()
  }

  clipAll(() => {
    const grainSlope = 0.065
    for (let i = 0; i < 165; i++) {
      const x0 = minXMm + rand() * spanX
      const y0 = rand() * 226
      const len = 10 + rand() * 38
      const halfW = 0.55 + rand() * 1.15
      const segs = 5, leftPts = [], rightPts = []
      for (let s = 0; s <= segs; s++) {
        const t = s / segs
        const yy = y0 + t * len
        const xx = x0 + t * len * grainSlope + Math.sin(t * Math.PI * 2 + i) * 0.55
        const taper = Math.sin(t * Math.PI) * (0.65 + rand() * 0.55)
        const hw = Math.max(0.18, halfW * taper)
        leftPts.push([xx - hw, yy]); rightPts.push([xx + hw, yy])
      }
      carveFill(c => {
        c.beginPath()
        c.moveTo(leftPts[0][0], mmY(leftPts[0][1]))
        for (let s = 1; s <= segs; s++) c.lineTo(leftPts[s][0], mmY(leftPts[s][1]))
        for (let s = segs; s >= 0; s--) c.lineTo(rightPts[s][0], mmY(rightPts[s][1]))
        c.closePath()
      }, 0.58 + rand() * 0.34)
    }

    for (let i = 0; i < 420; i++) {
      const px = minXMm + rand() * spanX, py = rand() * 226
      carveFill(c => {
        c.beginPath()
        c.ellipse(px, mmY(py), 0.35 + rand() * 0.85, 0.8 + rand() * 3.2, (rand() - 0.5) * 0.35, 0, Math.PI * 2)
      }, 0.50 + rand() * 0.38)
    }

    for (let i = 0; i < 65; i++) {
      const x0 = minXMm + rand() * spanX, y0 = rand() * 222, len = 14 + rand() * 34
      raiseStroke(c => {
        c.beginPath()
        c.moveTo(x0, mmY(y0))
        c.quadraticCurveTo(x0 + len * 0.5 * grainSlope + (rand() - 0.5) * 1.2, mmY(y0 + len * 0.5), x0 + len * grainSlope, mmY(y0 + len))
      }, 0.9 + rand() * 1.4, 232, 0.31, '#202228')
    }

    for (const [ox, oy, r] of [[12.6, 155.0, 3.8], [12.6, 155.0, 2.0], [6.5, 102.5, 3.3]]) {
      carveStroke(c => { c.beginPath(); c.ellipse(ox, mmY(oy), r * 0.65, r * 1.25, 0.14, 0, Math.PI * 2) }, 0.95, 0.82)
      raiseFill(c => { c.beginPath(); c.ellipse(ox, mmY(oy), r * 0.36, r * 0.72, 0.14, 0, Math.PI * 2) }, 234, 0.30, '#212329')
    }

    // Sculpted vertical DEAN winged logo
    const traceWingBed = c => {
      c.beginPath()
      c.moveTo(9.2, mmY(54.0))
      c.bezierCurveTo(18.5, mmY(60.0), 27.2, mmY(68.0), 33.4, mmY(77.5))
      c.bezierCurveTo(31.6, mmY(108.0), 31.4, mmY(138.0), 32.0, mmY(158.0))
      c.quadraticCurveTo(25.2, mmY(170.0), 17.5, mmY(178.0))
      c.bezierCurveTo(10.8, mmY(166.0), 6.4, mmY(148.0), 6.6, mmY(129.0))
      c.bezierCurveTo(7.0, mmY(110.0), 11.0, mmY(92.0), 9.2, mmY(54.0))
      c.closePath()
    }
    carveFill(traceWingBed, 0.80)
    carveStroke(traceWingBed, 1.8, 0.88)

    raiseFill(c => {
      c.beginPath()
      c.moveTo(10.6, mmY(58.5))
      c.bezierCurveTo(12.2, mmY(94.0), 8.2, mmY(112.0), 8.2, mmY(129.0))
      c.bezierCurveTo(8.2, mmY(147.0), 12.2, mmY(164.0), 17.5, mmY(174.5))
      c.quadraticCurveTo(24.5, mmY(166.0), 30.8, mmY(155.5))
      c.bezierCurveTo(30.2, mmY(135.0), 30.4, mmY(108.0), 31.8, mmY(79.0))
      c.bezierCurveTo(26.5, mmY(70.5), 18.5, mmY(63.5), 10.6, mmY(58.5))
      c.closePath()
    }, 236, 0.30, '#21242a')

    for (let k = 0; k < 22; k++) {
      const wx = 10.0 + rand() * 20.5, wy = 66.0 + rand() * 98.0, wlen = 8 + rand() * 22
      carveStroke(c => {
        c.beginPath(); c.moveTo(wx, mmY(wy)); c.lineTo(wx + wlen * 0.06, mmY(wy + wlen))
      }, 0.45 + rand() * 0.55, 0.48 + rand() * 0.28)
    }

    const lowerNotches = [
      [[30.8, 103.5], [22.5, 95.0], [13.5, 81.5]],
      [[31.5,  96.0], [23.2, 85.5], [12.5, 70.0]],
      [[32.0,  88.5], [24.2, 77.5], [13.2, 62.5]],
      [[32.2,  81.0], [25.5, 71.5], [17.0, 61.0]]
    ]
    for (const [p0, p1, p2] of lowerNotches) {
      carveStroke(c => { c.beginPath(); c.moveTo(p0[0], mmY(p0[1])); c.quadraticCurveTo(p1[0], mmY(p1[1]), p2[0], mmY(p2[1])) }, 1.85, 0.86)
    }

    const upperNotches = [
      [[29.8, 151.0], [21.5, 158.0], [12.2, 165.0]],
      [[30.5, 156.5], [23.0, 164.0], [15.0, 171.5]],
      [[28.0, 146.5], [19.0, 151.5], [10.4, 155.5]]
    ]
    for (const [p0, p1, p2] of upperNotches) {
      carveStroke(c => { c.beginPath(); c.moveTo(p0[0], mmY(p0[1])); c.quadraticCurveTo(p1[0], mmY(p1[1]), p2[0], mmY(p2[1])) }, 1.7, 0.84)
    }

    const drawDeanText = (c, mode) => {
      c.save()
      c.translate(25.2, mmY(128.0))
      c.rotate(-Math.PI / 2 - 0.02)
      c.scale(1.02, 0.94)
      c.font = '900 9.6px Georgia, "Times New Roman", serif'
      c.textAlign = 'center'; c.textBaseline = 'middle'
      if (mode === 'carve') { c.lineWidth = 2.6; c.lineJoin = 'round'; c.strokeText('DEAN', 0, 0) }
      else c.fillText('DEAN', 0, 0)
      c.restore()
    }
    withMm(ctx, c => { c.strokeStyle = 'rgba(9, 10, 13, 0.95)'; drawDeanText(c, 'carve') })
    withMm(hCtx, c => { c.strokeStyle = '#1e1e1e'; drawDeanText(c, 'carve') })
    withMm(rCtx, c => { c.strokeStyle = '#e6e6e6'; drawDeanText(c, 'carve') })
    withMm(ctx, c => { c.fillStyle = '#262930'; drawDeanText(c, 'raise') })
    withMm(hCtx, c => { c.fillStyle = '#f2f2f2'; drawDeanText(c, 'raise') })
    withMm(rCtx, c => { c.fillStyle = '#484848'; drawDeanText(c, 'raise') })

    raiseFill(c => {
      c.beginPath()
      c.moveTo(21.5, mmY(164.0)); c.lineTo(35.0, mmY(166.5))
      c.lineTo(37.5, mmY(193.5)); c.lineTo(22.5, mmY(201.5))
      c.closePath()
    }, 230, 0.31, '#1f2228')

    const drawRC7Text = (c, mode) => {
      c.save()
      c.translate(27.8, mmY(181.0))
      c.rotate(-Math.PI / 2 + 0.14)
      c.scale(1.06, 0.90)
      c.font = '900 8.6px Arial, Helvetica, sans-serif'
      c.textAlign = 'center'; c.textBaseline = 'middle'
      if (mode === 'carve') { c.lineWidth = 2.2; c.lineJoin = 'round'; c.strokeText('RC7', 0, 0) }
      else c.fillText('RC7', 0, 0)
      c.restore()
    }
    withMm(ctx, c => { c.strokeStyle = 'rgba(9, 10, 13, 0.94)'; drawRC7Text(c, 'carve') })
    withMm(hCtx, c => { c.strokeStyle = '#1d1d1d'; drawRC7Text(c, 'carve') })
    withMm(rCtx, c => { c.strokeStyle = '#e6e6e6'; drawRC7Text(c, 'carve') })
    withMm(ctx, c => { c.fillStyle = '#262930'; drawRC7Text(c, 'raise') })
    withMm(hCtx, c => { c.fillStyle = '#f2f2f2'; drawRC7Text(c, 'raise') })
    withMm(rCtx, c => { c.fillStyle = '#484848'; drawRC7Text(c, 'raise') })

    carveStroke(c => { c.beginPath(); c.moveTo(31.8, mmY(172.0)); c.lineTo(33.8, mmY(190.5)) }, 0.72, 0.76)
  })

  carveStroke(traceCarvedInterior, 1.05, 0.76)
  raiseStroke(c => {
    c.beginPath()
    c.moveTo(9.2, mmY(232.0))
    c.bezierCurveTo(14.2, mmY(217.5), 24.5, mmY(203.0), 40.6, mmY(195.0))
    c.bezierCurveTo(33.0, mmY(152.0), 34.0, mmY(108.0), 41.6, mmY(71.5))
    c.bezierCurveTo(30.5, mmY(51.5), 24.6, mmY(26.0), 23.8, mmY(0.0))
  }, 4.6, 240, 0.27, '#22252b')

  const map = new T.CanvasTexture(dCanvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const normalMap = heightCanvasToNormalTexture(hCanvas, 2.35, false)
  const roughnessMap = new T.CanvasTexture(rCanvas)
  roughnessMap.anisotropy = 8
  return { map, normalMap, roughnessMap }
}

// ============================================================================
// 4B. REAR HEADSTOCK GRAPHICS DECAL (EXACT MATCH TO IMAGE 3!)
//     - Iconic Black Winged "DCR / DEAN CUSTOM RUN / DEAN" Crest above chin
//     - Crisp Black "CE / RoHS Compliant / WEEE" Regulatory Box near beak
//     - Uses only public model & factory markings (no individual edition number)
// ============================================================================

function createRC7XBackHeadGraphicTexture(minXMm, maxXMm, minYMm, maxYMm) {
  // Plane sits on back face (rotation.y = Math.PI) covering [minX..maxX] x [minY..maxY].
  // Because rotation.y = PI flips local X -> world -X:
  //   plane local x = -worldX -> canvas u = (-worldX - (-maxX)) / spanX = (maxX - worldX) / spanX
  //   plane local y = +worldY -> canvas v = (maxY - worldY) / spanY (top=maxY, bottom=minY)
  const w = 768, h = 2048
  const spanX = maxXMm - minXMm
  const spanY = maxYMm - minYMm
  const pxPerMmX = w / spanX
  const pxPerMmY = h / spanY

  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, w, h)

  // Helper: position in headstock physical mm (worldX: +treble/-bass, worldY: +tip/-nut),
  // and orient upright like Image 3 (top of letters -> -X bass/tuners, left->right -> +Y tip to -Y nut)!
  // In back-plane canvas coords:
  //   canvas +X corresponds to world -X (bass/tuners!)
  //   canvas +Y corresponds to world -Y (nut!)
  // Therefore, to draw with local +X running tip->nut (canvas +Y) and local -Y pointing UP toward tuners (canvas +X):
  //   rotate by +Math.PI / 2 in mm space! Let's verify:
  //   local (1, 0) -> (cos 90, sin 90) = (0, +1) = canvas +Y (toward nut!)
  //   local (0, -1) -> (sin 90, -cos 90) = (+1, 0) = canvas +X (toward tuners / bass!)
  //   EXACT MATCH TO IMAGE 3!
  function drawStampAt(worldXMm, worldYMm, tiltRad, drawFn) {
    ctx.save()
    ctx.scale(pxPerMmX, pxPerMmY)
    ctx.translate(maxXMm - worldXMm, maxYMm - worldYMm)
    ctx.rotate(Math.PI / 2 + tiltRad)
    drawFn(ctx)
    ctx.restore()
  }

  const ink = 'rgba(18, 17, 15, 0.92)'

  // 1. WINGED "DCR / DEAN CUSTOM RUN / DEAN" CREST LOGO
  //    (Centered cleanly inside lower-treble chin with generous maple margins like Image 3!)
  drawStampAt(16.0, 81.0, 0.04, c => {
    c.scale(0.82, 0.82)
    c.fillStyle = ink
    c.strokeStyle = ink
    c.lineJoin = 'round'
    c.lineCap = 'round'

    // Sweeping symmetrical spiky black wings fanning upward & outward on both sides!
    for (const s of [-1, 1]) {
      c.beginPath()
      c.moveTo(s * 10.5, 7.2)
      c.bezierCurveTo(s * 18.5, 3.0, s * 22.8, -5.5, s * 21.8, -15.5)
      // Outer feathered pinion tips stepping back inward
      c.lineTo(s * 18.2, -9.8)
      c.lineTo(s * 18.8, -13.2)
      c.lineTo(s * 15.0, -5.8)
      c.lineTo(s * 15.5, -9.2)
      c.lineTo(s * 11.2, -2.5)
      c.closePath()
      c.fill()

      // Lower fanned tail feathers curving underneath the shield
      for (let f = 0; f < 5; f++) {
        const yBase = -1.5 + f * 2.55
        const len = 18.5 - f * 1.4
        const drop = 1.8 + f * 1.8
        c.beginPath()
        c.moveTo(s * 8.5, yBase)
        c.quadraticCurveTo(s * (8.5 + len * 0.55), yBase + drop * 0.35, s * (7.5 + len), yBase + drop)
        c.lineTo(s * (7.5 + len * 0.72), yBase + drop + 1.5)
        c.quadraticCurveTo(s * (8.5 + len * 0.38), yBase + drop * 0.4 + 1.1, s * 8.2, yBase + 1.6)
        c.closePath()
        c.fill()
      }
    }

    // Central crest shield silhouette (solid black with arched top & pointed bottom)
    c.beginPath()
    c.moveTo(-13.8, -9.5)
    c.lineTo(0, -12.6)
    c.lineTo(13.8, -9.5)
    c.lineTo(12.2, 2.2)
    c.quadraticCurveTo(7.5, 9.4, 0, 11.4)
    c.quadraticCurveTo(-7.5, 9.4, -12.2, 2.2)
    c.closePath()
    c.fill()

    // Knock out maple-showing letters "DCR" and 3 vertical shield bars inside the crest!
    c.save()
    c.globalCompositeOperation = 'destination-out'
    c.fillStyle = '#000'
    c.font = '900 11.6px "Arial Black", Impact, sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('DCR', 0, -3.2)

    // Shield vertical stripes beneath DCR
    c.fillRect(-5.8, 2.2, 3.0, 4.4)
    c.fillRect( 2.8, 2.2, 3.0, 4.4)

    // Curved ribbon banner cutout across bottom of shield
    c.beginPath()
    c.arc(0, -9.0, 16.5, Math.PI * 0.28, Math.PI * 0.72)
    c.lineWidth = 3.1
    c.stroke()
    c.restore()

    // Crisp black border & "DEAN CUSTOM RUN" micro-text inside the curved ribbon banner!
    c.lineWidth = 0.7
    c.beginPath()
    c.arc(0, -9.0, 18.0, Math.PI * 0.27, Math.PI * 0.73)
    c.stroke()
    c.beginPath()
    c.arc(0, -9.0, 15.0, Math.PI * 0.28, Math.PI * 0.72)
    c.stroke()

    const bannerText = 'DEAN CUSTOM RUN'
    c.font = '900 2.05px Arial, Helvetica, sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let i = 0; i < bannerText.length; i++) {
      const frac = (i / (bannerText.length - 1)) - 0.5
      const a = Math.PI * 0.5 - frac * 1.12
      const r = 16.5
      c.save()
      c.translate(Math.cos(a) * r, -9.0 + Math.sin(a) * r)
      c.rotate(a - Math.PI * 0.5)
      c.fillText(bannerText[i], 0, 0)
      c.restore()
    }

    // Bold curved serif "DEAN" lettering arcing cleanly beneath the winged crest!
    const deanChars = ['D', 'E', 'A', 'N']
    const deanAngles = [0.40, 0.13, -0.13, -0.40]
    c.font = '900 7.2px Georgia, "Times New Roman", serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let i = 0; i < 4; i++) {
      const a = Math.PI * 0.5 + deanAngles[i]
      const r = 24.0
      c.save()
      c.translate(Math.cos(a) * r, -9.5 + Math.sin(a) * r)
      c.rotate(a - Math.PI * 0.5)
      c.fillText(deanChars[i], 0, 0)
      c.restore()
    }
  })

  // 2. "CE / RoHS Compliant / WEEE" REGULATORY BOX STAMP
  //    (Tucked cleanly along the lower-treble beak WELL below the 7th Grover tuner like Image 3!)
  drawStampAt(27.5, 175.0, 0.03, c => {
    c.scale(0.86, 0.86)
    c.strokeStyle = ink
    c.fillStyle = ink
    c.lineWidth = 0.85

    // Outer rounded rectangle border (~31.5mm x 10.6mm matching Image 3!)
    const bw = 31.5, bh = 10.6, r = 1.8
    const bx = -bw / 2, by = -bh / 2
    c.beginPath()
    c.roundRect(bx, by, bw, bh, r)
    c.stroke()

    // Left: "CE" conformance mark
    c.font = '900 6.2px Arial, Helvetica, sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('CE', -11.4, 0.2)

    // Center: solid black rounded pill with knocked-out white "RoHS" + "Compliant" below!
    c.beginPath()
    c.roundRect(-6.8, -3.7, 16.0, 5.2, 1.3)
    c.fill()
    c.save()
    c.globalCompositeOperation = 'destination-out'
    c.font = '900 4.6px Arial, Helvetica, sans-serif'
    c.fillText('RoHS', 1.2, -0.95)
    c.restore()

    c.font = '700 2.15px Arial, Helvetica, sans-serif'
    c.fillText('Compliant', 1.2, 3.25)

    // Right: Crossed-out WEEE wheelie bin icon!
    const wx = 12.2, wy = 0.0
    c.lineWidth = 0.65
    // Bin body trapezoid
    c.beginPath()
    c.moveTo(wx - 1.8, wy - 2.3)
    c.lineTo(wx + 1.8, wy - 2.3)
    c.lineTo(wx + 1.3, wy + 2.3)
    c.lineTo(wx - 1.3, wy + 2.3)
    c.closePath()
    c.stroke()
    // Lid & bottom solid bar
    c.beginPath(); c.moveTo(wx - 2.1, wy - 2.6); c.lineTo(wx + 2.1, wy - 2.6); c.stroke()
    c.fillRect(wx - 2.2, wy + 3.1, 4.4, 0.8)
    // Diagonal cross-out X
    c.beginPath()
    c.moveTo(wx - 2.6, wy - 2.7); c.lineTo(wx + 2.6, wy + 2.6)
    c.moveTo(wx + 2.6, wy - 2.7); c.lineTo(wx - 2.6, wy + 2.6)
    c.stroke()
  })

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// Helper to build a smooth rounded polygon T.Shape from millimeter vertices
function roundedPolygonShapeMm(ptsMm, cornerRadiusMm = 6) {
  const s = new T.Shape()
  const n = ptsMm.length
  for (let i = 0; i < n; i++) {
    const prev = ptsMm[(i - 1 + n) % n]
    const curr = ptsMm[i]
    const next = ptsMm[(i + 1) % n]
    const v1x = prev[0] - curr[0], v1y = prev[1] - curr[1]
    const v2x = next[0] - curr[0], v2y = next[1] - curr[1]
    const l1 = Math.hypot(v1x, v1y) || 1
    const l2 = Math.hypot(v2x, v2y) || 1
    const r = Math.min(cornerRadiusMm, l1 * 0.35, l2 * 0.35)
    const pStart = [(curr[0] + (v1x / l1) * r) * 0.001, (curr[1] + (v1y / l1) * r) * 0.001]
    const pEnd = [(curr[0] + (v2x / l2) * r) * 0.001, (curr[1] + (v2y / l2) * r) * 0.001]
    if (i === 0) s.moveTo(pStart[0], pStart[1])
    else s.lineTo(pStart[0], pStart[1])
    s.quadraticCurveTo(curr[0] * 0.001, curr[1] * 0.001, pEnd[0], pEnd[1])
  }
  s.closePath()
  return s
}

// ============================================================================
// 5. BUILD THE DEAN RUSTY COOLEY RC7X LAZER MASTERPIECE
// ============================================================================

export function buildRC7X() {
  const group = new T.Group()
  group.rotation.set(0.04, -0.18, 0)
  group.position.y = -0.055

  const fbTex = createCooleyFretboardTexture()
  const emgTex = createEMG707CoverTexture()
  const maplePBR = getWoodPBR('maple')
  const pebbled = getPebbledPlasticMaps()

  const chromeMat = createMetalMaterial('chrome')

  // Pure neutral glossy jet-black plated steel for Original Floyd Rose 7-string, dome knob & Grovers
  const floydBlackMat = new T.MeshPhysicalMaterial({
    color: 0x17181b,
    metalness: 0.88,
    roughness: 0.18,
    clearcoat: 0.52,
    clearcoatRoughness: 0.10
  })
  // Slightly satin neutral black steel for threaded rods, base recesses & screws
  const floydSatinMat = new T.MeshStandardMaterial({
    color: 0x1c1d21,
    metalness: 0.82,
    roughness: 0.32
  })
  // Subtle dark gunmetal/black-chrome screw heads so back plate screws read cleanly (Image 4!)
  const backScrewMat = new T.MeshStandardMaterial({
    color: 0x2c2e34,
    metalness: 0.85,
    roughness: 0.28
  })
  const knurledGlossBlack = floydBlackMat.clone()
  knurledGlossBlack.normalMap = getKnurledMetalNormalMap()
  knurledGlossBlack.normalScale = new T.Vector2(0.42, 0.42)

  // Smooth sleek glossy black dome knob barrel (ultra-subtle grip matching Image 2!)
  const knobBarrelMat = floydBlackMat.clone()
  knobBarrelMat.normalMap = getKnurledMetalNormalMap()
  knobBarrelMat.normalScale = new T.Vector2(0.14, 0.14)

  const blackPlastic = createBlackPlasticMaterial()
  const glossBlackPlateMat = new T.MeshPhysicalMaterial({
    color: 0x0b0c0e,
    roughness: 0.12,
    metalness: 0.02,
    clearcoat: 0.94,
    clearcoatRoughness: 0.06
  })
  const matteBatteryBoxMat = new T.MeshStandardMaterial({
    color: 0x242529,
    roughness: 0.64,
    roughnessMap: pebbled.roughnessMap,
    normalMap: pebbled.normalMap,
    normalScale: new T.Vector2(0.24, 0.24)
  })
  const nylonWasherMat = new T.MeshStandardMaterial({
    color: 0xc8ccd2,
    roughness: 0.46,
    metalness: 0.04
  })
  const darkCavity = new T.MeshStandardMaterial({ color: 0x050607, roughness: 0.92 })

  // Solid smooth satin-matte black for body rim, sides, belly cut & back (exact match to Image 4!)
  const blackBodyMat = new T.MeshPhysicalMaterial({
    color: 0x151619,
    roughness: 0.44,
    metalness: 0.04,
    clearcoat: 0.08,
    clearcoatRoughness: 0.46
  })

  // Clone maple map so back/neck has delicate creamy blonde grain matching Image 3 & Image 4!
  const fineMapleMap = maplePBR.map.clone()
  fineMapleMap.needsUpdate = true
  fineMapleMap.repeat.set(1.6, 1.2)
  const satinMapleMat = new T.MeshPhysicalMaterial({
    color: 0xfaebd0,
    map: fineMapleMap,
    normalMap: maplePBR.normalMap,
    normalScale: new T.Vector2(0.18, 0.18),
    roughness: 0.40,
    clearcoat: 0.16,
    clearcoatRoughness: 0.40
  })

  const cooleyBoardMat = new T.MeshPhysicalMaterial({
    map: fbTex,
    normalMap: maplePBR.normalMap,
    normalScale: new T.Vector2(0.26, 0.26),
    roughness: 0.30,
    clearcoat: 0.52,
    clearcoatRoughness: 0.18
  })

  const emgCoverMat = new T.MeshStandardMaterial({
    color: 0x1c1d22,
    roughness: 0.54,
    roughnessMap: pebbled.roughnessMap,
    normalMap: pebbled.normalMap,
    normalScale: new T.Vector2(0.22, 0.22)
  })
  const emgFaceMat = new T.MeshStandardMaterial({
    map: emgTex,
    roughness: 0.52,
    roughnessMap: pebbled.roughnessMap,
    normalMap: pebbled.normalMap,
    normalScale: new T.Vector2(0.18, 0.18)
  })

  const woundStringMat = new T.MeshStandardMaterial({ color: 0xb2b9c4, metalness: 0.90, roughness: 0.32 })
  const plainStringMat = new T.MeshStandardMaterial({ color: 0xd0d6e0, metalness: 0.95, roughness: 0.18 })
  const tinyScrewGeo = new T.CylinderGeometry(0.00145, 0.00145, 0.0009, 10)
  tinyScrewGeo.rotateX(Math.PI / 2)

  // --------------------------------------------------------------------------
  // A. CARVED BLADE SUPERSTRAT BODY: LASER-ETCHED BLACK TOP + SOLID SATIN-BLACK BACK
  // --------------------------------------------------------------------------
  const bodyGeo = carvedBody(RC7X_OUTLINE_MM, {
    thickness: BODY_THICK,
    radius: BODY_RIM_RADIUS,
    backRadius: 0.0036,
    cap: 0.0024,
    drop: rc7xFrontDrop,
    lift: rc7xBackLift
  })
  const { min: bMin, max: bMax } = bodyGeo.boundingBox
  const laserTex = createXenocideLaserTextures(
    bMin.x * 1000, bMax.x * 1000, bMin.y * 1000, bMax.y * 1000
  )

  // Black-on-black laser-etched top: dry satin charcoal wood lands vs dead-matte charred recesses!
  const laserTopMat = new T.MeshPhysicalMaterial({
    map: laserTex.map,
    normalMap: laserTex.normalMap,
    normalScale: new T.Vector2(0.76, 0.76),
    roughnessMap: laserTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.04,
    clearcoat: 0.0
  })

  // Group 0 = laser-etched front face; Group 1 = rounded rim bevel; Group 2 = sides & sculpted back!
  const bodyMesh = new T.Mesh(bodyGeo, [laserTopMat, blackBodyMat, blackBodyMat])
  bodyMesh.castShadow = true
  bodyMesh.receiveShadow = true
  group.add(bodyMesh)

  // --------------------------------------------------------------------------
  // B. COOLEY-SPEC THIN 7-STRING MAPLE NECK + CUSTOM ECLIPSE-INLAY FRETBOARD
  // --------------------------------------------------------------------------
  {
    const segY = 38, segU = 18
    const positions = [], uvs = [], indices = []
    const headAngleRad = T.MathUtils.degToRad(13)
    const headOriginY = NUT_Y + 0.0132
    const headOriginZ = FB_BASE_Z + 0.0008
    const headBackZAtY = y => {
      const yBackRef = headOriginY - RC7X_HEAD_THICK * Math.sin(headAngleRad)
      const zBackRef = headOriginZ - RC7X_HEAD_THICK * Math.cos(headAngleRad)
      return zBackRef - (y - yBackRef) * Math.tan(headAngleRad)
    }
    const neckStartY = 0.044 // Cleanly meets the sculpted black bolt-on heel at y ≈ +52mm!
    const neckEndY = NUT_Y + 0.036
    for (let j = 0; j <= segY; j++) {
      const ty = j / segY
      const y = T.MathUtils.lerp(neckStartY, neckEndY, ty)
      const halfW = neckWidthAtY(Math.min(y, NUT_Y)) * 0.5
      const heelBlend = Math.pow(1 - T.MathUtils.clamp(ty * 6.0, 0, 1), 2)
      const baseDepth = T.MathUtils.lerp(0.0155, 0.0124, Math.min(1, (y - neckStartY) / (NUT_Y - neckStartY))) + heelBlend * 0.009
      const tTrans = T.MathUtils.smoothstep(y, NUT_Y - 0.004, neckEndY)
      const zPlane = headBackZAtY(y) + 0.0012
      for (let i = 0; i <= segU; i++) {
        const u = i / segU, theta = Math.PI * u
        const sinT = Math.sin(theta)
        const zNeck = -Math.pow(sinT, 0.72) * baseDepth
        const zTarget = Math.min(0, T.MathUtils.lerp(-0.001, zPlane, Math.pow(sinT, 0.35)))
        const z = T.MathUtils.lerp(zNeck, zTarget, tTrans)
        positions.push(-Math.cos(theta) * halfW, y, z)
        uvs.push(u, ty * 2.2)
      }
    }
    const stride = segU + 1
    for (let j = 0; j < segY; j++) {
      for (let i = 0; i < segU; i++) {
        const a = j * stride + i, b = a + 1, c = a + stride, d = c + 1
        indices.push(a, c, b, b, c, d)
      }
    }
    const neckGeo = new T.BufferGeometry()
    neckGeo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    neckGeo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
    neckGeo.setIndex(indices)
    neckGeo.computeVertexNormals()
    const neckMesh = new T.Mesh(neckGeo, satinMapleMat)
    neckMesh.castShadow = true
    group.add(neckMesh)
  }

  // Curved 7-string Blonde Maple Fretboard with Custom Celestial Inlays!
  const fbGroup = new T.Group()
  group.add(fbGroup)

  const fbSegX = 16, fbSegY = 28
  const fbPos = [], fbUV = [], fbIdx = []
  for (let j = 0; j <= fbSegY; j++) {
    const ty = j / fbSegY
    const y = T.MathUtils.lerp(FB_END_Y, NUT_Y, ty)
    const halfW = neckWidthAtY(y) * 0.5
    for (let i = 0; i <= fbSegX; i++) {
      const u = i / fbSegX
      const x = T.MathUtils.lerp(-halfW, halfW, u)
      fbPos.push(x, y, fbSurfaceZ(x))
      fbUV.push(u, ty)
    }
  }
  const fbStride = fbSegX + 1
  for (let j = 0; j < fbSegY; j++) {
    for (let i = 0; i < fbSegX; i++) {
      const a = j * fbStride + i, b = a + 1, c = a + fbStride, d = c + 1
      fbIdx.push(a, b, c, b, d, c)
    }
  }
  const fbGeo = new T.BufferGeometry()
  fbGeo.setAttribute('position', new T.Float32BufferAttribute(fbPos, 3))
  fbGeo.setAttribute('uv', new T.Float32BufferAttribute(fbUV, 2))
  fbGeo.setIndex(fbIdx)
  fbGeo.computeVertexNormals()
  const fbMesh = new T.Mesh(fbGeo, cooleyBoardMat)
  fbMesh.receiveShadow = true
  fbGroup.add(fbMesh)

  for (const s of [-1, 1]) {
    const sPos = []
    for (let i = 0; i <= 1; i++) {
      const y = i === 0 ? FB_END_Y : NUT_Y
      const x = s * neckWidthAtY(y) * 0.5
      sPos.push(x, y, fbSurfaceZ(x), x, y, 0)
    }
    const sGeo = new T.BufferGeometry()
    sGeo.setAttribute('position', new T.Float32BufferAttribute(sPos, 3))
    sGeo.setIndex(s > 0 ? [0, 1, 2, 1, 3, 2] : [1, 0, 2, 3, 1, 2])
    sGeo.computeVertexNormals()
    fbGroup.add(new T.Mesh(sGeo, satinMapleMat))
  }
  const fbCap = new T.Mesh(new T.BoxGeometry(FB_END_W, 0.002, FB_BASE_Z + 0.0014), satinMapleMat)
  fbCap.position.set(0, FB_END_Y, (FB_BASE_Z + 0.0014) * 0.5)
  fbGroup.add(fbCap)

  // 24 Jumbo Curved Frets + Bass-Edge Side Dots
  for (let n = 1; n <= 24; n++) {
    const fy = fretY(n)
    const halfW = neckWidthAtY(fy) * 0.5 - 0.0004
    const pts = []
    for (let k = 0; k <= 10; k++) {
      const x = T.MathUtils.lerp(-halfW, halfW, k / 10)
      pts.push(new T.Vector3(x, fy, fbSurfaceZ(x) + FRET_LIFT))
    }
    fbGroup.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 12, FRET_RADIUS, 8, false), chromeMat))
  }
  const sideDotGeo = new T.CylinderGeometry(0.0011, 0.0011, 0.0005, 10)
  sideDotGeo.rotateZ(Math.PI / 2)
  for (const fret of [3, 5, 7, 9, 12, 15, 17, 19, 21, 24]) {
    const ym = (fretY(fret - 1) + fretY(fret)) * 0.5
    const halfW = neckWidthAtY(ym) * 0.5
    const offsets = (fret === 12 || fret === 24) ? [-0.0032, 0.0032] : [0]
    for (const dy of offsets) {
      const dot = new T.Mesh(sideDotGeo, blackPlastic)
      dot.position.set(-halfW - 0.00015, ym + dy, FB_BASE_Z * 0.58)
      fbGroup.add(dot)
    }
  }

  // 7-String All-Black Floyd Rose Locking Nut (3 clamping blocks, 4 black socket bolts: 1 - 2 - 1)
  const NUT_LEN = 0.0132
  const NUT_MID_Y = NUT_Y + NUT_LEN * 0.5
  const nutShelf = new T.Mesh(new T.BoxGeometry(NUT_W, NUT_LEN, FB_BASE_Z + 0.0005), satinMapleMat)
  nutShelf.position.set(0, NUT_MID_Y, (FB_BASE_Z + 0.0005) * 0.5)
  fbGroup.add(nutShelf)

  const lockBase = new T.Mesh(new RoundedBoxGeometry(NUT_W + 0.0008, NUT_LEN, 0.0052, 2, 0.0006), floydBlackMat)
  lockBase.position.set(0, NUT_MID_Y, FB_BASE_Z + 0.0018)
  fbGroup.add(lockBase)

  const nutLip = new T.Mesh(new RoundedBoxGeometry(NUT_W + 0.0008, 0.0022, 0.0026, 2, 0.0004), floydBlackMat)
  nutLip.position.set(0, NUT_Y + 0.0012, FB_BASE_Z + 0.0044)
  fbGroup.add(nutLip)

  const clampSpecs = [
    { x: -0.0166, w: 0.0118, bolts: [-0.0166] },
    { x:  0.0000, w: 0.0184, bolts: [-0.0044, 0.0044] },
    { x:  0.0166, w: 0.0118, bolts: [0.0166] }
  ]
  for (const { x, w, bolts } of clampSpecs) {
    const clamp = new T.Mesh(new RoundedBoxGeometry(w, 0.0094, 0.0025, 2, 0.0005), floydSatinMat)
    clamp.position.set(x, NUT_MID_Y + 0.0006, FB_BASE_Z + 0.0052)
    fbGroup.add(clamp)
    for (const bx of bolts) {
      const capHead = new T.Mesh(new T.CylinderGeometry(0.0022, 0.0022, 0.0017, 16), floydSatinMat)
      capHead.rotation.x = Math.PI / 2
      capHead.position.set(bx, NUT_MID_Y + 0.0006, FB_BASE_Z + 0.0068)
      fbGroup.add(capHead)
      const hexSocket = new T.Mesh(new T.CylinderGeometry(0.0011, 0.0011, 0.0008, 6), darkCavity)
      hexSocket.rotation.x = Math.PI / 2
      hexSocket.position.set(bx, NUT_MID_Y + 0.0006, FB_BASE_Z + 0.0074)
      fbGroup.add(hexSocket)
    }
  }

  // --------------------------------------------------------------------------
  // C. 13°-ANGLED 7-IN-LINE CARVED BLACK DEAN HEADSTOCK + NATURAL MAPLE BACK
  //    (Back graphics & 7 Black Grover Rotomatics matched to Image 3!)
  // --------------------------------------------------------------------------
  const HEAD_ANGLE = T.MathUtils.degToRad(13)
  const HEAD_THICK = RC7X_HEAD_THICK
  const headGroup = new T.Group()
  headGroup.position.set(0, NUT_Y + NUT_LEN, FB_BASE_Z + 0.0008)
  headGroup.rotation.x = -HEAD_ANGLE
  group.add(headGroup)

  const headShape = buildRC7XHeadShape()

  const headCapGeo = new T.ExtrudeGeometry(headShape, {
    depth: 0.0022, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.0004, bevelThickness: 0.0005
  })
  headCapGeo.translate(0, 0, -0.0027)
  headCapGeo.computeBoundingBox()
  const { min: hMin, max: hMax } = headCapGeo.boundingBox
  {
    const p = headCapGeo.attributes.position, u = headCapGeo.attributes.uv
    const sx = hMax.x - hMin.x, sy = hMax.y - hMin.y
    for (let i = 0; i < p.count; i++) {
      u.setXY(i, (p.getX(i) - hMin.x) / sx, (p.getY(i) - hMin.y) / sy)
    }
  }

  const headFaceTex = createRC7XHeadstockFaceTextures(
    hMin.x * 1000, hMax.x * 1000, hMin.y * 1000, hMax.y * 1000
  )
  const headFaceMat = new T.MeshPhysicalMaterial({
    map: headFaceTex.map,
    normalMap: headFaceTex.normalMap,
    normalScale: new T.Vector2(1.05, 1.05),
    roughnessMap: headFaceTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.05,
    clearcoat: 0.0
  })
  const blackFaceRimMat = new T.MeshPhysicalMaterial({
    color: 0x22252b,
    roughness: 0.36,
    metalness: 0.05,
    clearcoat: 0.14,
    clearcoatRoughness: 0.36
  })

  const headCapMesh = new T.Mesh(headCapGeo, [headFaceMat, blackFaceRimMat])
  headCapMesh.castShadow = true
  headCapMesh.receiveShadow = true
  headGroup.add(headCapMesh)

  const headBackGeo = new T.ExtrudeGeometry(headShape, {
    depth: HEAD_THICK - 0.0028, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.0005, bevelThickness: 0.0006
  })
  headBackGeo.translate(0, 0, -HEAD_THICK + 0.0004)
  headBackGeo.computeBoundingBox()
  {
    const { min, max } = headBackGeo.boundingBox
    const p = headBackGeo.attributes.position, u = headBackGeo.attributes.uv
    for (let i = 0; i < p.count; i++) {
      u.setXY(i, (p.getX(i) - min.x) / (max.x - min.x), (p.getY(i) - min.y) / (max.y - min.y))
    }
  }
  const headBackMesh = new T.Mesh(headBackGeo, satinMapleMat)
  headBackMesh.castShadow = true
  headBackMesh.receiveShadow = true
  headGroup.add(headBackMesh)

  // Full rear headstock graphics decal (Winged DCR Dean Custom Run crest + CE/RoHS stamp, Image 3!)
  const backSpanX = hMax.x - hMin.x
  const backSpanY = hMax.y - hMin.y
  const backHeadTex = createRC7XBackHeadGraphicTexture(
    hMin.x * 1000, hMax.x * 1000, hMin.y * 1000, hMax.y * 1000
  )
  const backHeadDecal = new T.Mesh(
    new T.PlaneGeometry(backSpanX, backSpanY),
    new T.MeshStandardMaterial({
      map: backHeadTex,
      transparent: true,
      alphaTest: 0.04,
      roughness: 0.42,
      depthWrite: false
    })
  )
  backHeadDecal.position.set((hMin.x + hMax.x) * 0.5, (hMin.y + hMax.y) * 0.5, -HEAD_THICK - 0.00035)
  backHeadDecal.rotation.y = Math.PI
  headGroup.add(backHeadDecal)

  // Sleek Black Arch-Top Truss Rod Cover flush against back of locking nut
  const trcShape = new T.Shape()
  trcShape.moveTo(-0.0120, 0.0002)
  trcShape.lineTo(-0.0090, 0.0410)
  trcShape.quadraticCurveTo(0.0, 0.0560, 0.0090, 0.0410)
  trcShape.lineTo(0.0120, 0.0002)
  trcShape.closePath()
  const trc = new T.Mesh(
    new T.ExtrudeGeometry(trcShape, {
      depth: 0.0014, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.0005, bevelThickness: 0.00045
    }),
    blackPlastic
  )
  trc.position.set(0, 0, 0.0001)
  headGroup.add(trc)

  const trcScrew = new T.Mesh(new T.CylinderGeometry(0.00145, 0.00145, 0.0009, 14), floydBlackMat)
  trcScrew.rotation.x = Math.PI / 2
  trcScrew.position.set(0, 0.0445, 0.0020)
  headGroup.add(trcScrew)
  for (const rot of [0, Math.PI / 2]) {
    const slot = new T.Mesh(new T.BoxGeometry(0.0018, 0.00032, 0.00025), darkCavity)
    slot.position.set(0, 0.0445, 0.00248)
    slot.rotation.z = rot
    headGroup.add(slot)
  }

  // 7-in-Line Gloss Black Grover Rotomatic Die-Cast Tuners (back detail matched to Image 3!)
  const groverBtnShape = new T.Shape()
  groverBtnShape.absellipse(0, 0, 0.0056, 0.0076, 0, Math.PI * 2, false, 0)
  const groverBtnGeo = new T.ExtrudeGeometry(groverBtnShape, {
    depth: 0.0026, bevelEnabled: true, bevelSegments: 4, bevelSize: 0.0018, bevelThickness: 0.0018
  })
  groverBtnGeo.translate(0, 0, -0.0013)

  // D-shaped Grover rear base flange with angled nut-side (bottom-right in Image 3!) mounting ear tab!
  const groverBaseShape = new T.Shape()
  groverBaseShape.moveTo(0.0068,  0.0076)
  groverBaseShape.lineTo(0.0068, -0.0076)
  groverBaseShape.lineTo(-0.0020, -0.0076)
  groverBaseShape.absarc(-0.0020, 0.0000, 0.0076, -Math.PI * 0.5, -Math.PI * 1.42, true)
  groverBaseShape.lineTo(-0.0072,  0.0094) // mounting screw ear tab on nut-side!
  groverBaseShape.quadraticCurveTo(-0.0040,  0.0112, -0.0005,  0.0092)
  groverBaseShape.lineTo(0.0042,  0.0076)
  groverBaseShape.closePath()
  const groverBaseGeo = new T.ExtrudeGeometry(groverBaseShape, {
    depth: 0.0022, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.0005, bevelThickness: 0.0005
  })
  groverBaseGeo.translate(0, 0, -0.0011)

  const tunerPostPositions = []
  const tStart = new T.Vector2(-0.0280, 0.0495)
  const tStep = new T.Vector2(0.00634, 0.02263)
  const bassEdgeAngle = Math.atan2(0.2320 - 0.0375, 0.0092 - (-0.0388))
  const tOutAngle = bassEdgeAngle + Math.PI / 2
  headGroup.updateMatrix()
  const mHead = headGroup.matrix.clone()
  // Varied natural tuner button rotations matching Image 3!
  const btnTiltAngles = [0.42, 0.18, 0.52, -0.05, 0.48, 0.15, 0.65]

  for (let i = 0; i < 7; i++) {
    const tx = tStart.x + i * tStep.x
    const ty = tStart.y + i * tStep.y

    const tg = new T.Group()
    tg.position.set(tx, ty, 0)
    headGroup.add(tg)

    // Front washer, hex bushing nut, collar & glossy black capstan post
    const washer = new T.Mesh(new T.CylinderGeometry(0.0061, 0.0062, 0.0010, 24), floydBlackMat)
    washer.rotation.x = Math.PI / 2; washer.position.z = 0.0005
    tg.add(washer)

    const hexNut = new T.Mesh(new T.CylinderGeometry(0.0048, 0.0048, 0.0024, 6), floydBlackMat)
    hexNut.rotation.x = Math.PI / 2; hexNut.rotation.y = i * 0.4; hexNut.position.z = 0.0021
    tg.add(hexNut)

    const collar = new T.Mesh(new T.TorusGeometry(0.0040, 0.00045, 8, 24), floydBlackMat)
    collar.position.z = 0.0032
    tg.add(collar)

    const post = new T.Mesh(new T.CylinderGeometry(0.0027, 0.0029, 0.0080, 20), floydBlackMat)
    post.rotation.x = Math.PI / 2; post.position.z = 0.0062
    tg.add(post)

    const capDome = new T.Mesh(new T.SphereGeometry(0.0027, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), floydBlackMat)
    capDome.rotation.x = Math.PI / 2; capDome.scale.set(1, 0.45, 1); capDome.position.z = 0.0101
    tg.add(capDome)

    const wrapMat = i < 4 ? woundStringMat : plainStringMat
    const wrapRadius = [0.00046, 0.00038, 0.00030, 0.00024, 0.00018, 0.00015, 0.00012][i]
    const turns = i < 3 ? 2 : 3
    for (let j = 0; j < turns; j++) {
      const wrap = new T.Mesh(new T.TorusGeometry(0.00285, wrapRadius, 8, 24), wrapMat)
      wrap.position.z = 0.0056 + j * (wrapRadius * 2.15)
      tg.add(wrap)
    }

    // Rear Gloss Black Grover Rotomatic die-cast housing (exact match to Image 3!)
    const rear = new T.Group()
    rear.position.z = -HEAD_THICK - 0.0008
    rear.rotation.z = tOutAngle
    tg.add(rear)

    // Baseplate flange flush against maple wood
    const baseFlange = new T.Mesh(groverBaseGeo, floydBlackMat)
    baseFlange.position.z = -0.0012
    rear.add(baseFlange)

    // Vertical rectangular worm-gear barrel block on bass-outward side
    const wormBlock = new T.Mesh(new RoundedBoxGeometry(0.0074, 0.0148, 0.0102, 3, 0.0016), floydBlackMat)
    wormBlock.position.set(0.0032, 0, -0.0052)
    rear.add(wormBlock)

    // Signature glossy domed hemispherical Grover rear gear cover cap!
    const gearDome = new T.Mesh(
      new T.SphereGeometry(0.0068, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      floydBlackMat
    )
    gearDome.rotation.x = -Math.PI / 2
    gearDome.scale.set(1.0, 1.0, 0.92)
    gearDome.position.set(-0.0020, 0, -0.0046)
    rear.add(gearDome)

    // Mounting screw sitting inside the nut-side angled ear tab (exact bottom-right in Image 3!)
    const tabScrew = new T.Mesh(new T.CylinderGeometry(0.0014, 0.0014, 0.0016, 12), backScrewMat)
    tabScrew.rotation.x = Math.PI / 2
    tabScrew.position.set(-0.0052, 0.0086, -0.0026)
    rear.add(tabScrew)

    // Compact stepped black shaft barrel + iconic pale-grey nylon spacer washer + kidney-bean button!
    const shaftBase = new T.Mesh(new T.CylinderGeometry(0.0034, 0.0038, 0.0058, 16), floydBlackMat)
    shaftBase.rotation.z = Math.PI / 2
    shaftBase.position.set(0.0096, 0, -0.0052)
    rear.add(shaftBase)

    const shaftMid = new T.Mesh(new T.CylinderGeometry(0.0024, 0.0026, 0.0076, 16), floydBlackMat)
    shaftMid.rotation.z = Math.PI / 2
    shaftMid.position.set(0.0154, 0, -0.0052)
    rear.add(shaftMid)

    // Thin pale-grey/white nylon spacer ring right beneath every Grover button (Image 3!)
    const nylonRing = new T.Mesh(new T.CylinderGeometry(0.0031, 0.0031, 0.0014, 18), nylonWasherMat)
    nylonRing.rotation.z = Math.PI / 2
    nylonRing.position.set(0.0180, 0, -0.0052)
    rear.add(nylonRing)

    const btnCollar = new T.Mesh(new T.CylinderGeometry(0.0032, 0.0029, 0.0022, 16), floydBlackMat)
    btnCollar.rotation.z = Math.PI / 2
    btnCollar.position.set(0.0198, 0, -0.0052)
    rear.add(btnCollar)

    const btn = new T.Mesh(groverBtnGeo, floydBlackMat)
    btn.position.set(0.0258, 0, -0.0052)
    btn.rotation.x = btnTiltAngles[i]
    rear.add(btn)

    tunerPostPositions.push(new T.Vector3(tx + 0.00285, ty, 0.0063).applyMatrix4(mHead))
  }

  // --------------------------------------------------------------------------
  // D. CALIBRATED 7-STRING ACTION & CLEARANCES
  // --------------------------------------------------------------------------
  const saddleSpacing = 0.0104
  const nutSpacing = 0.00655
  // Authentic Floyd Rose staggered intonation offsets (metres, relative to BRIDGE_Y)
  const intonationY = [-0.0022, -0.0012, -0.0004, 0.0002, 0.0012, 0.0020, 0.0026]

  const { strings: actionStrings, pickupTop } = stringAction({
    count: 7,
    nutSpacing,
    saddleSpacing,
    nutY: () => NUT_Y,
    bridgeY: t => BRIDGE_Y + intonationY[Math.round(t * 6)],
    surface: fbSurfaceZ,
    fretHeight: FRET_LIFT + FRET_RADIUS,
    bass: 0.0020,
    treble: 0.0015
  })

  // --------------------------------------------------------------------------
  // E. DIRECT-MOUNT SLANTED NECK EMG 707 + STRAIGHT BRIDGE EMG 707 (Image 1 & 2!)
  //    (Single centered semicircular U-notch ear & 1 black screw per narrow end!)
  // --------------------------------------------------------------------------
  const emgW = 0.0885, emgH = 0.0378
  const neckPuY = -0.0355, neckPuAngle = -0.182
  const bridgePuY = -0.1135, bridgePuAngle = 0.0

  // EMG 707 rounded-rect cover with single semicircular U-notch recessed into left & right ends
  function buildEMG707CoverShape(w, h, cornerR, notchR) {
    const hw = w * 0.5, hh = h * 0.5
    const s = new T.Shape()
    s.moveTo(-hw + cornerR, -hh)
    s.lineTo(hw - cornerR, -hh)
    s.quadraticCurveTo(hw, -hh, hw, -hh + cornerR)
    // Right end semicircular U-notch around mounting screw!
    s.lineTo(hw, -notchR)
    s.absarc(hw, 0, notchR, -Math.PI / 2, Math.PI / 2, true)
    s.lineTo(hw, hh - cornerR)
    s.quadraticCurveTo(hw, hh, hw - cornerR, hh)
    s.lineTo(-hw + cornerR, hh)
    s.quadraticCurveTo(-hw, hh, -hw, hh - cornerR)
    // Left end semicircular U-notch around mounting screw!
    s.lineTo(-hw, notchR)
    s.absarc(-hw, 0, notchR, Math.PI / 2, -Math.PI / 2, true)
    s.lineTo(-hw, -hh + cornerR)
    s.quadraticCurveTo(-hw, -hh, -hw + cornerR, -hh)
    s.closePath()
    return s
  }

  function addEMG707(yPos, rotZ) {
    const emgD = T.MathUtils.clamp(pickupTop(yPos, emgH * 0.5, rotZ, 0.0020), 0.0086, 0.0106)
    const pu = partGroup(group, yPos === neckPuY ? 'neckPickup' : 'bridgePickup')
    pu.position.set(0, yPos, 0)
    pu.rotation.z = rotZ

    const ao = createContactShadow(emgW + 0.016, emgH + 0.015, 0.45)
    ao.position.z = 0.00025
    pu.add(ao)

    // Crisp direct-mount dark routed cavity
    const cav = new T.Mesh(
      new T.ExtrudeGeometry(roundedRectShape(emgW + 0.0036, emgH + 0.0034, 0.0035), { depth: 0.001, bevelEnabled: false }),
      darkCavity
    )
    cav.position.z = -0.0004
    pu.add(cav)

    // Main EMG 707 soapbar body with single centered U-notch ears (exact Image 1 & 2 profile!)
    const bevel = 0.0014
    const coverShape = buildEMG707CoverShape(emgW - bevel * 2, emgH - bevel * 2, 0.0024, 0.0034)
    const coverGeo = new T.ExtrudeGeometry(coverShape, {
      depth: emgD - bevel * 2,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelSize: bevel,
      bevelThickness: bevel
    })
    coverGeo.translate(0, 0, bevel)
    const cover = new T.Mesh(coverGeo, emgCoverMat)
    cover.castShadow = true
    cover.receiveShadow = true
    pu.add(cover)

    // Recessed floor inside the two semicircular U-notches + 1 black mounting screw per side!
    for (const sx of [-1, 1]) {
      const earX = sx * (emgW * 0.5 - 0.0018)
      const earBase = new T.Mesh(new T.CylinderGeometry(0.0044, 0.0044, emgD * 0.42, 16), emgCoverMat)
      earBase.rotation.x = Math.PI / 2
      earBase.position.set(earX, 0, emgD * 0.21)
      pu.add(earBase)

      const screwHead = new T.Mesh(new T.CylinderGeometry(0.0020, 0.0016, 0.0012, 14), floydSatinMat)
      screwHead.rotation.x = Math.PI / 2
      screwHead.position.set(earX, 0, emgD * 0.44)
      pu.add(screwHead)

      for (const rot of [0, Math.PI / 2]) {
        const sl = new T.Mesh(new T.BoxGeometry(0.0022, 0.00038, 0.0003), darkCavity)
        sl.position.set(earX, 0, emgD * 0.44 + 0.00062)
        sl.rotation.z = rot
        pu.add(sl)
      }
    }

    // Matte top face plate carrying crisp metallic champagne "EMG" badge
    const faceGeo = new T.ShapeGeometry(coverShape)
    faceGeo.computeBoundingBox()
    const { min, max } = faceGeo.boundingBox
    const p = faceGeo.attributes.position, u = faceGeo.attributes.uv
    for (let i = 0; i < p.count; i++) {
      u.setXY(i, (p.getX(i) - min.x) / (max.x - min.x), (p.getY(i) - min.y) / (max.y - min.y))
    }
    const face = new T.Mesh(faceGeo, emgFaceMat)
    face.position.z = emgD + 0.00018
    pu.add(face)
  }

  addEMG707(neckPuY, neckPuAngle)
  addEMG707(bridgePuY, bridgePuAngle)

  // --------------------------------------------------------------------------
  // F. RECESSED ALL-BLACK ORIGINAL FLOYD ROSE 7-STRING (EXACT MATCH TO IMAGE 2!)
  //    - Contoured baseplate with curved knife-edge pivot cutouts & Floyd Rose wing
  //    - Externally-threaded hollow black tremolo arm collar/socket on treble wing
  //    - 7 multi-part sculpted saddles (front hex screw, ramp, peak, U-channel,
  //      string-lock block, long horizontal black threaded clamping bolt)
  //    - Elevated angled rear fine-tuner bridge arch & 7 glossy black thumbscrews
  // --------------------------------------------------------------------------
  const bridgeGroup = new T.Group()
  bridgeGroup.position.y = BRIDGE_Y

  const bridgeFrontW = 0.097
  const bridgeRearW = 0.077
  const studX = 0.0428
  const studY = 0.0142
  const { mounts, segment } = tremoloParts(group, bridgeGroup, studY, 0.0034)

  const bridgeAO = createContactShadow(bridgeFrontW + 0.022, 0.090, 0.56)
  bridgeAO.position.set(0, -0.017, 0.00025)
  mounts.add(bridgeAO)

  // Deep recessed routing pocket (wider front wing + slightly narrower rear tail pocket)
  const cavShape = new T.Shape()
  cavShape.moveTo(-0.047,  0.0205)
  cavShape.lineTo( 0.048,  0.0205)
  cavShape.quadraticCurveTo(0.0515, 0.0205, 0.0515, 0.0165)
  cavShape.lineTo( 0.0515, -0.0125)
  cavShape.quadraticCurveTo(0.0515, -0.0165, 0.0465, -0.0170)
  cavShape.lineTo( 0.0425, -0.0175)
  cavShape.lineTo( 0.0425, -0.0505)
  cavShape.quadraticCurveTo(0.0425, -0.0550, 0.0380, -0.0550)
  cavShape.lineTo(-0.0380, -0.0550)
  cavShape.quadraticCurveTo(-0.0425, -0.0550, -0.0425, -0.0505)
  cavShape.lineTo(-0.0425, -0.0175)
  cavShape.lineTo(-0.0465, -0.0170)
  cavShape.quadraticCurveTo(-0.0505, -0.0165, -0.0505, -0.0125)
  cavShape.lineTo(-0.0505,  0.0165)
  cavShape.quadraticCurveTo(-0.0505, 0.0205, -0.047, 0.0205)
  cavShape.closePath()
  const cavFloor = new T.Mesh(
    new T.ExtrudeGeometry(cavShape, { depth: 0.0014, bevelEnabled: false }),
    darkCavity
  )
  cavFloor.position.z = -0.0005
  mounts.add(cavFloor)

  // Authentic contoured Original Floyd Rose 7-String Baseplate!
  const bpShape = new T.Shape()
  bpShape.moveTo(-0.0475,  0.0185)
  bpShape.lineTo(-0.0458,  0.0185)
  bpShape.quadraticCurveTo(-0.0428, 0.0120, -0.0385, 0.0165) // Bass knife-edge pivot cutout
  bpShape.lineTo( 0.0385,  0.0165)
  bpShape.quadraticCurveTo( 0.0428, 0.0120,  0.0458, 0.0185) // Treble knife-edge pivot cutout
  bpShape.lineTo( 0.0480,  0.0185)
  bpShape.quadraticCurveTo( 0.0500, 0.0185, 0.0500, 0.0155)
  bpShape.lineTo( 0.0500, -0.0115) // Treble arm-collar wing!
  bpShape.quadraticCurveTo( 0.0500, -0.0148, 0.0462, -0.0150)
  bpShape.lineTo( 0.0390, -0.0150)
  bpShape.lineTo( 0.0390, -0.0465)
  bpShape.quadraticCurveTo( 0.0390, -0.0495, 0.0360, -0.0495)
  bpShape.lineTo(-0.0360, -0.0495)
  bpShape.quadraticCurveTo(-0.0390, -0.0495, -0.0390, -0.0465)
  bpShape.lineTo(-0.0390, -0.0150)
  bpShape.lineTo(-0.0462, -0.0150)
  bpShape.quadraticCurveTo(-0.0490, -0.0148, -0.0490, -0.0115)
  bpShape.lineTo(-0.0490,  0.0155)
  bpShape.quadraticCurveTo(-0.0490, 0.0185, -0.0475, 0.0185)
  bpShape.closePath()

  const bp = new T.Mesh(
    new T.ExtrudeGeometry(bpShape, {
      depth: 0.0028, bevelEnabled: true, bevelSize: 0.0005, bevelThickness: 0.0005, bevelSegments: 2
    }),
    floydBlackMat
  )
  bp.position.z = 0.0009
  bp.castShadow = true
  bp.receiveShadow = true
  bridgeGroup.add(bp)

  // Subtle embossed "Floyd Rose" stamp along bass wing of baseplate (Image 1!)
  const frWingDecal = new T.Mesh(
    new T.PlaneGeometry(0.0064, 0.0256),
    new T.MeshBasicMaterial({ map: createFloydRoseWingDecal(), transparent: true, depthWrite: false })
  )
  frWingDecal.position.set(-0.0442, -0.0022, 0.00435)
  bridgeGroup.add(frWingDecal)

  // 2 Recessed Gloss Black Pivot Mounting Studs with Hex Allen Sockets (Image 2!)
  for (const sx of [-studX, studX]) {
    const studFlange = new T.Mesh(new T.CylinderGeometry(0.0049, 0.0052, 0.0022, 20), floydBlackMat)
    studFlange.rotation.x = Math.PI / 2; studFlange.position.set(sx, studY, 0.0034)
    mounts.add(studFlange)

    const studPost = new T.Mesh(new T.CylinderGeometry(0.0036, 0.0039, 0.0046, 20), floydBlackMat)
    studPost.rotation.x = Math.PI / 2; studPost.position.set(sx, studY, 0.0048)
    mounts.add(studPost)

    const studHex = new T.Mesh(new T.CylinderGeometry(0.0018, 0.0018, 0.0012, 6), darkCavity)
    studHex.rotation.x = Math.PI / 2; studHex.position.set(sx, studY, 0.0068)
    mounts.add(studHex)
  }

  // Iconic Externally-Threaded Hollow Black Floyd Rose Tremolo Arm Collar/Socket (Image 2!)
  {
    const colG = new T.Group()
    colG.position.set(0.0432, -0.0032, 0.0042)
    bridgeGroup.add(colG)

    const baseRing = new T.Mesh(new T.CylinderGeometry(0.0054, 0.0058, 0.0018, 22), floydBlackMat)
    baseRing.rotation.x = Math.PI / 2; baseRing.position.z = 0.0009
    colG.add(baseRing)

    const collarWall = new T.Mesh(new T.CylinderGeometry(0.0044, 0.0045, 0.0066, 22), floydBlackMat)
    collarWall.rotation.x = Math.PI / 2; collarWall.position.z = 0.0048
    collarWall.castShadow = true
    colG.add(collarWall)

    // Fine external thread rings around the coupling collar!
    for (let t = 0; t < 5; t++) {
      const th = new T.Mesh(new T.TorusGeometry(0.00455, 0.00028, 6, 22), floydSatinMat)
      th.position.z = 0.0024 + t * 0.00115
      colG.add(th)
    }

    // Hollow black inner bore!
    const boreRim = new T.Mesh(new T.TorusGeometry(0.0037, 0.00065, 8, 22), floydBlackMat)
    boreRim.position.z = 0.0080
    colG.add(boreRim)
    const boreHole = new T.Mesh(new T.CylinderGeometry(0.0030, 0.0030, 0.0024, 18), darkCavity)
    boreHole.rotation.x = Math.PI / 2; boreHole.position.z = 0.0074
    colG.add(boreHole)
  }

  // Elevated Angled Rear Fine-Tuner Tailpiece Bridge Arch (open underneath for lock bolts, Image 2!)
  {
    // Left & right structural side stanchions lifting the fine-tuner arch above the rear lock bolts
    for (const sx of [-bridgeRearW * 0.5 + 0.0028, bridgeRearW * 0.5 - 0.0028]) {
      const leg = new T.Mesh(new RoundedBoxGeometry(0.0056, 0.0155, 0.0128, 2, 0.0012), floydBlackMat)
      leg.position.set(sx, -0.0415, 0.0086)
      leg.rotation.x = -0.18
      leg.castShadow = true
      bridgeGroup.add(leg)
    }
    // Main angled top fine-tuner housing bar spanning all 7 strings
    const archBar = new T.Mesh(new RoundedBoxGeometry(bridgeRearW, 0.0128, 0.0056, 3, 0.0014), floydBlackMat)
    archBar.position.set(0, -0.0418, 0.0128)
    archBar.rotation.x = -0.22
    archBar.castShadow = true
    bridgeGroup.add(archBar)

    // Front bevel lip along fine-tuner bridge
    const archLip = new T.Mesh(new RoundedBoxGeometry(bridgeRearW - 0.002, 0.0052, 0.0044, 2, 0.0010), floydBlackMat)
    archLip.position.set(0, -0.0345, 0.0108)
    archLip.rotation.x = -0.35
    bridgeGroup.add(archLip)
  }

  // 7 Multi-Part Sculpted Original Floyd Rose Saddles + Long Black Lock Bolts + Fine Tuners (Image 2!)
  for (let i = 0; i < 7; i++) {
    const sInfo = actionStrings[i]
    const sx = sInfo.xBridge
    const dy = intonationY[i]
    const peakZ = sInfo.saddleTop

    const sg = new T.Group()
    sg.position.set(sx, dy, 0)
    bridgeGroup.add(sg)

    // 1. Front intonation clamping foot (slotted tongue sticking forward toward bridge pickup)
    const foot = new T.Mesh(new RoundedBoxGeometry(0.0082, 0.0120, 0.0028, 2, 0.0005), floydBlackMat)
    foot.position.set(0, 0.0082, 0.0052)
    sg.add(foot)

    // Black hex socket-head cap intonation screw on the front tongue (7 neat hex screws in Image 2!)
    const intoScrew = new T.Mesh(new T.CylinderGeometry(0.0022, 0.0022, 0.0022, 16), floydBlackMat)
    intoScrew.rotation.x = Math.PI / 2
    intoScrew.position.set(0, 0.0102, 0.0074)
    sg.add(intoScrew)
    const intoHex = new T.Mesh(new T.CylinderGeometry(0.0011, 0.0011, 0.0008, 6), darkCavity)
    intoHex.rotation.x = Math.PI / 2
    intoHex.position.set(0, 0.0102, 0.0083)
    sg.add(intoHex)

    // 2. Raised string-break bridge peak (exact height = sInfo.saddleTop!)
    const bridgeBlockH = peakZ - 0.0040
    const peak = new T.Mesh(new RoundedBoxGeometry(0.0090, 0.0068, bridgeBlockH, 2, 0.0009), floydBlackMat)
    peak.position.set(0, 0.0006, 0.0040 + bridgeBlockH * 0.5)
    peak.castShadow = true
    sg.add(peak)

    // 3. Twin machined side cheeks forming open U-channel saddle pocket behind the peak!
    const cheekH = bridgeBlockH * 0.88
    for (const cx of [-0.0033, 0.0033]) {
      const cheek = new T.Mesh(new RoundedBoxGeometry(0.0024, 0.0165, cheekH, 2, 0.0005), floydBlackMat)
      cheek.position.set(cx, -0.0095, 0.0040 + cheekH * 0.5)
      cheek.castShadow = true
      sg.add(cheek)
    }

    // Saddle floor & rear threaded collar wall holding the long horizontal string-lock bolt
    const saddleFloor = new T.Mesh(new RoundedBoxGeometry(0.0088, 0.0160, 0.0022, 1, 0.0004), floydSatinMat)
    saddleFloor.position.set(0, -0.0095, 0.0049)
    sg.add(saddleFloor)

    const rearWall = new T.Mesh(new RoundedBoxGeometry(0.0088, 0.0042, cheekH * 0.92, 2, 0.0006), floydBlackMat)
    rearWall.position.set(0, -0.0168, 0.0040 + cheekH * 0.46)
    sg.add(rearWall)

    // 4. Square black steel string-lock insert block sitting cleanly inside the U-channel!
    const insertBlock = new T.Mesh(new RoundedBoxGeometry(0.0042, 0.0052, cheekH * 0.72, 2, 0.0005), floydSatinMat)
    insertBlock.position.set(0, -0.0062, 0.0054 + cheekH * 0.36)
    sg.add(insertBlock)

    // 5. Long horizontal ALL-BLACK threaded string-lock clamping bolt running back under fine tuners!
    const boltZ = 0.0076
    const boltLen = 0.0325
    const lockShaft = new T.Mesh(new T.CylinderGeometry(0.00165, 0.00165, boltLen, 12), floydSatinMat)
    lockShaft.position.set(0, -0.018 - boltLen * 0.5, boltZ)
    sg.add(lockShaft)

    // Subtle thread rings along the visible middle stretch of the black lock bolt (Image 2!)
    for (let tr = 0; tr < 7; tr++) {
      const ring = new T.Mesh(new T.TorusGeometry(0.00182, 0.00024, 6, 12), floydBlackMat)
      ring.rotation.x = Math.PI / 2
      ring.position.set(0, -0.0205 - tr * 0.0020, boltZ)
      sg.add(ring)
    }

    // Rear cylindrical socket-cap head + dark Allen hex socket peeking out under the fine-tuner lip (Image 1!)
    const lockCap = new T.Mesh(new T.CylinderGeometry(0.0027, 0.0027, 0.0046, 14), floydBlackMat)
    lockCap.position.set(0, -0.0492 - dy, boltZ)
    sg.add(lockCap)

    // 6. Glossy black knurled fine-tuner thumbscrew perched atop the angled rear arch (Image 2!)
    const ftGroup = new T.Group()
    ftGroup.position.set(sx, -0.0422, 0.0168)
    ftGroup.rotation.x = -0.22
    bridgeGroup.add(ftGroup)

    const ftStem = new T.Mesh(new T.CylinderGeometry(0.0022, 0.0022, 0.0048, 12), floydSatinMat)
    ftStem.rotation.x = Math.PI / 2; ftStem.position.z = -0.0020
    ftGroup.add(ftStem)

    const ftBarrel = new T.Mesh(new T.CylinderGeometry(0.0040, 0.0041, 0.0056, 20), knurledGlossBlack)
    ftBarrel.rotation.x = Math.PI / 2; ftBarrel.position.z = 0.0018
    ftBarrel.castShadow = true
    ftGroup.add(ftBarrel)

    // Mirror-gloss beveled circular top cap (catches crisp studio highlights like Image 2!)
    const ftCap = new T.Mesh(new T.CylinderGeometry(0.0036, 0.0040, 0.0011, 20), floydBlackMat)
    ftCap.rotation.x = Math.PI / 2; ftCap.position.z = 0.0049
    ftGroup.add(ftCap)
  }

  // --------------------------------------------------------------------------
  // G. FRONT CONTROLS: GLOSSY BLACK DOME VOLUME KNOB + DIRECT-MOUNT 3-WAY BLADE
  //    (Exact measured coordinates & black screws from Image 1 & Image 2!)
  // --------------------------------------------------------------------------
  {
    const knobG = partGroup(group, 'volume')
    knobG.position.set(0.0725, -0.1515, 0)

    const kAO = createContactShadow(0.030, 0.030, 0.52)
    kAO.position.z = 0.00025
    knobG.add(kAO)

    const kCyl = new T.Mesh(new T.CylinderGeometry(0.0094, 0.0096, 0.0155, 32), knobBarrelMat)
    kCyl.rotation.x = Math.PI / 2; kCyl.position.z = 0.0080; kCyl.castShadow = true
    knobG.add(kCyl)

    // Smooth glossy black rounded dome top (catches bright studio reflection like Image 2!)
    const kDome = new T.Mesh(
      new T.SphereGeometry(0.0094, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      floydBlackMat
    )
    kDome.rotation.x = Math.PI / 2
    kDome.scale.set(1, 0.36, 1)
    kDome.position.z = 0.0156
    knobG.add(kDome)
  }

  // Direct-Mount Angled 3-Way Blade Switch with 2 BLACK Phillips Screws (Image 1 & Image 2!)
  {
    const bladeG = new T.Group()
    bladeG.position.set(0.1000, -0.1395, 0)
    bladeG.rotation.z = 0.39
    group.add(bladeG)

    const swSlot = new T.Mesh(new T.BoxGeometry(0.0024, 0.028, 0.0014), darkCavity)
    swSlot.position.z = 0.0003
    bladeG.add(swSlot)

    // Visible brushed-steel switch frame plate peeking just inside the narrow routed slot (Image 1 & 2!)
    const swChassis = new T.Mesh(new T.BoxGeometry(0.0016, 0.024, 0.0011), chromeMat)
    swChassis.position.z = 0.00055
    bladeG.add(swChassis)

    // 2 Black oval-head Phillips mounting screws at standard 41.3mm (±20.6mm) spacing!
    for (const sy of [-0.0206, 0.0206]) {
      const sc = new T.Mesh(new T.CylinderGeometry(0.0022, 0.0018, 0.0013, 14), backScrewMat)
      sc.rotation.x = Math.PI / 2
      sc.position.set(0, sy, 0.00075)
      bladeG.add(sc)
      for (const rot of [0, Math.PI / 2]) {
        const cross = new T.Mesh(new T.BoxGeometry(0.0022, 0.00038, 0.0003), darkCavity)
        cross.position.set(0, sy, 0.00142)
        cross.rotation.z = rot
        bladeG.add(cross)
      }
    }

    // Crisp thin steel blade lever peeking out of slot + sleek glossy black barrel switch tip!
    const swLever = new T.Mesh(new T.BoxGeometry(0.0012, 0.0040, 0.0135), chromeMat)
    swLever.position.set(0, -0.0032, 0.0068)
    swLever.rotation.x = -0.22
    bladeG.add(swLever)

    const swTip = new T.Mesh(new RoundedBoxGeometry(0.0046, 0.0094, 0.0088, 3, 0.0022), floydBlackMat)
    swTip.position.set(0, -0.0052, 0.0148)
    swTip.rotation.x = -0.22
    swTip.castShadow = true
    bladeG.add(swTip)

    // The blade sweeps along the angled slot, starting at the bridge end.
    addSelector(bladeG, swLever, swTip, 0.34)
  }

  // Rim-Mounted Black Output Jack & Black Strap Pins (aligned flush to refined body rim!)
  {
    const rimJack = sampleBodyRim(RC7X_OUTLINE_MM, 0.125, -0.258, { rimRadius: BODY_RIM_RADIUS, outwardSignX: 1 })
    const rimJackG = new T.Group()
    rimJackG.position.set(rimJack.x, rimJack.y, -BODY_THICK * 0.5)
    rimJackG.rotation.z = rimJack.rotZ
    group.add(rimJackG)

    const jPlate = new T.Mesh(new T.CylinderGeometry(0.0072, 0.0074, 0.0028, 20), floydBlackMat)
    jPlate.position.y = 0.0006
    rimJackG.add(jPlate)
    const jNut = new T.Mesh(new T.CylinderGeometry(0.0056, 0.0056, 0.0022, 6), floydBlackMat)
    jNut.position.y = 0.0022
    rimJackG.add(jNut)
    const jHole = new T.Mesh(new T.CylinderGeometry(0.0033, 0.0033, 0.0025, 16), darkCavity)
    jHole.position.y = 0.0024
    rimJackG.add(jHole)
  }

  function addRC7XStrapPin(pos, rotZ) {
    const sp = new T.Group()
    sp.position.set(...pos)
    sp.rotation.z = rotZ
    const stem = new T.Mesh(new T.CylinderGeometry(0.0036, 0.0046, 0.0078, 16), floydBlackMat)
    stem.position.y = 0.0039
    sp.add(stem)
    const cap = new T.Mesh(new T.CylinderGeometry(0.0064, 0.0044, 0.0034, 18), floydBlackMat)
    cap.position.y = 0.0086
    sp.add(cap)
    group.add(sp)
  }
  const topPinRim = sampleBodyRim(RC7X_OUTLINE_MM, -0.105, 0.130, { rimRadius: BODY_RIM_RADIUS, outwardSignX: -1 })
  addRC7XStrapPin([topPinRim.x, topPinRim.y, -BODY_THICK * 0.5], 0.42)
  addRC7XStrapPin([0.0, -0.2985 - BODY_RIM_RADIUS, -BODY_THICK * 0.5], Math.PI)

  // --------------------------------------------------------------------------
  // H. SOLID SATIN-BLACK BACK HARDWARE (EXACT MATCH TO IMAGE 4!)
  //    - 4 Recessed Black Neck Bolts in Flush Black Ferrules on sculpted heel
  //    - Glossy Black Tremolo Cover with 2 OPEN Vertical Slots + 2 3D Chrome Springs!
  //    - 5/6-Sided Glossy Black Control Cavity Cover with Integrated 9V Battery Box!
  // --------------------------------------------------------------------------

  // 1. 4 Recessed Black Neck Bolts in Flush Black Ferrules (exact trapezoid from Image 4!)
  for (const [bx, by] of [[-0.018, 0.034], [0.018, 0.034], [-0.020, 0.002], [0.020, 0.002]]) {
    const bz = rc7xBackSurfaceZ(bx, by)
    const fer = new T.Mesh(new T.CylinderGeometry(0.0068, 0.0070, 0.0018, 22), floydBlackMat)
    fer.rotation.x = Math.PI / 2
    fer.position.set(bx, by, bz - 0.0003)
    group.add(fer)
    const well = new T.Mesh(new T.CylinderGeometry(0.0048, 0.0048, 0.0016, 18), darkCavity)
    well.rotation.x = Math.PI / 2
    well.position.set(bx, by, bz - 0.0006)
    group.add(well)
    const boltHead = new T.Mesh(new T.CylinderGeometry(0.0040, 0.0040, 0.0012, 16), floydSatinMat)
    boltHead.rotation.x = Math.PI / 2
    boltHead.position.set(bx, by, bz - 0.0008)
    group.add(boltHead)
  }

  // 2. Large Glossy Black Tremolo Spring Cavity Plate with 2 OPEN Vertical Slots & Visible Springs!
  {
    const tpX = 0.002, tpY = -0.129
    const tpW = 0.078, tpH = 0.130
    const plateZ = -BODY_THICK - 0.0014

    const tpShape = roundedRectShape(tpW, tpH, 0.0045)
    // Cut 2 genuine vertical capsule-shaped spring slots right through the glossy black plate!
    const slotOffsetsX = [-0.014, 0.014]
    const slotCenterYLocal = 0.016 // world y ≈ -0.113 (spans -0.086 to -0.140m, exact Image 4!)
    const slotHalfW = 0.0046
    const slotHalfL = 0.0265

    for (const sx of slotOffsetsX) {
      const hole = new T.Path()
      const cy = slotCenterYLocal
      const innerL = slotHalfL - slotHalfW
      hole.absarc(sx, cy + innerL, slotHalfW, 0, Math.PI, false)
      hole.absarc(sx, cy - innerL, slotHalfW, Math.PI, Math.PI * 2, false)
      hole.closePath()
      tpShape.holes.push(hole)
    }

    const tremPlate = new T.Mesh(
      new T.ExtrudeGeometry(tpShape, {
        depth: 0.0018, bevelEnabled: true, bevelSize: 0.0004, bevelThickness: 0.0004, bevelSegments: 2
      }),
      glossBlackPlateMat
    )
    tremPlate.position.set(tpX, tpY, plateZ)
    const cover = partGroup(group, 'cover')
    cover.add(tremPlate)

    // Recessed dark cavity backdrop directly behind the 2 open spring slots
    const springBacking = new T.Mesh(new T.PlaneGeometry(0.056, 0.072), darkCavity)
    springBacking.position.set(tpX, tpY + slotCenterYLocal, -BODY_THICK + 0.0002)
    springBacking.rotation.y = Math.PI
    group.add(springBacking)

    // 2 Realistic 3D Coiled Chrome Tremolo Springs visible right through the open slots (Image 4!)
    const springSpecs = [
      { xTop: tpX - 0.0132, yTop: tpY + slotCenterYLocal + 0.022, xBot: tpX - 0.0168, yBot: tpY + slotCenterYLocal - 0.025 },
      { xTop: tpX + 0.0132, yTop: tpY + slotCenterYLocal + 0.022, xBot: tpX + 0.0164, yBot: tpY + slotCenterYLocal - 0.025 }
    ]
    const springRingGeo = new T.TorusGeometry(0.0033, 0.00062, 6, 16)
    for (const sp of springSpecs) {
      const start = new T.Vector3(sp.xTop, sp.yTop, -BODY_THICK - 0.0002)
      const end = new T.Vector3(sp.xBot, sp.yBot, -BODY_THICK - 0.0002)
      const dir = new T.Vector3().subVectors(end, start)
      const len = dir.length()
      const springG = new T.Group()
      springG.position.copy(start)
      springG.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), dir.clone().normalize())
      group.add(springG)

      // Front spring claw hook loop at top end (clearly visible in Image 4!)
      const hookLoop = new T.Mesh(new T.TorusGeometry(0.0024, 0.00055, 6, 14), chromeMat)
      hookLoop.position.set(0, -0.0022, 0)
      springG.add(hookLoop)

      // 17 tight metallic spring coils spanning the slot!
      const coils = 17
      for (let c = 0; c < coils; c++) {
        const yOff = -0.0060 - (c / (coils - 1)) * (len - 0.0095)
        const coil = new T.Mesh(springRingGeo, chromeMat)
        coil.rotation.x = Math.PI / 2 + 0.09
        coil.position.set(0, yOff, 0)
        springG.add(coil)
      }
    }

    // 6 Countersunk Perimeter Screws on Tremolo Cover (3 along bass edge, 3 along treble edge!)
    for (const sx of [tpX - tpW * 0.5 + 0.0042, tpX + tpW * 0.5 - 0.0042]) {
      for (const sy of [tpY + tpH * 0.5 - 0.0065, tpY + 0.001, tpY - tpH * 0.5 + 0.0065]) {
        const sc = new T.Mesh(tinyScrewGeo, backScrewMat)
        sc.position.set(sx, sy, plateZ - 0.0003)
        cover.add(sc)
      }
    }
  }

  // 3. Large Multi-Sided Glossy Black Control Cavity Plate + Integrated 9V Battery Box (Image 4!)
  {
    const ctrlVertsMm = [
      [ 52.5, -101.0],
      [ 83.0,  -84.0],
      [124.5, -179.0],
      [110.0, -252.0],
      [ 73.0, -279.0],
      [ 52.5, -193.0]
    ]
    const ctrlShape = roundedPolygonShapeMm(ctrlVertsMm, 6.5)
    const ctrlPlateZ = -BODY_THICK - 0.0014
    const ctrlPlate = new T.Mesh(
      new T.ExtrudeGeometry(ctrlShape, {
        depth: 0.0018, bevelEnabled: true, bevelSize: 0.0004, bevelThickness: 0.0004, bevelSegments: 2
      }),
      glossBlackPlateMat
    )
    ctrlPlate.position.z = ctrlPlateZ
    group.add(ctrlPlate)

    // 5 Countersunk Perimeter Screws tucked neatly inside the 5 primary corners (Image 4!)
    const ctrlScrewsMm = [
      [ 56.5, -104.5],
      [ 82.0,  -91.5],
      [117.5, -179.0],
      [ 76.5, -271.0],
      [ 56.5, -192.0]
    ]
    for (const [sx, sy] of ctrlScrewsMm) {
      const sc = new T.Mesh(tinyScrewGeo, backScrewMat)
      sc.position.set(sx * 0.001, sy * 0.001, ctrlPlateZ - 0.0003)
      group.add(sc)
    }

    // Integrated Matte-Black Flip-Top 9V Active Battery Compartment Box mounted INSIDE
    // the glossy black control cavity plate (aligned strictly parallel to guitar axis, Image 4!)
    const battG = new T.Group()
    battG.position.set(0.089, -0.212, ctrlPlateZ - 0.0007)
    group.add(battG)

    // Outer matte textured rectangular bezel frame (31mm wide x 82mm long)
    const battBezel = new T.Mesh(new RoundedBoxGeometry(0.031, 0.082, 0.0024, 2, 0.0014), matteBatteryBoxMat)
    battG.add(battBezel)

    // Recessed dark seam groove framing the hinged flip-open lid
    const lidSeam = new T.Mesh(new RoundedBoxGeometry(0.0235, 0.062, 0.0012, 1, 0.0008), darkCavity)
    lidSeam.position.set(0, 0.002, -0.0008)
    battG.add(lidSeam)

    // Flip-open 9V compartment lid door
    const battLid = new T.Mesh(new RoundedBoxGeometry(0.0215, 0.058, 0.0016, 2, 0.0008), matteBatteryBoxMat)
    battLid.position.set(0, 0.002, -0.0010)
    battG.add(battLid)

    // Thumb-release latch tab & hinge accent at bridge-end of battery box
    const latch = new T.Mesh(new RoundedBoxGeometry(0.0115, 0.0095, 0.0016, 2, 0.0006), backScrewMat)
    latch.position.set(0, -0.0315, -0.0011)
    battG.add(latch)

    // 2 tiny mounting screws securing the battery bezel into the glossy control plate
    for (const by of [-0.0375, 0.0375]) {
      const bs = new T.Mesh(tinyScrewGeo, backScrewMat)
      bs.position.set(0, by, -0.0013)
      battG.add(bs)
    }
  }

  // --------------------------------------------------------------------------
  // I. 7 GRADUATED METALLIC STRINGS (EXACT SADDLE-PEAK TO NUT TO GROVER POSTS!)
  // --------------------------------------------------------------------------
  for (let i = 0; i < 7; i++) {
    const s = actionStrings[i]
    const sMat = i < 4 ? woundStringMat : plainStringMat

    // String exits cleanly out of the Floyd Rose saddle lock pocket over the peak!
    const pPocket = new T.Vector3(s.xBridge, s.yBridge - 0.0042, s.zBridge - 0.0022)
    const pSaddle = new T.Vector3(s.xBridge, s.yBridge + 0.0006, s.zBridge)
    const pNutFront = new T.Vector3(s.xNut, NUT_Y + 0.0012, s.zNut)
    const pNutBack = new T.Vector3(s.xNut, NUT_Y + NUT_LEN, s.zNut - 0.0003)
    const pPost = tunerPostPositions[i]

    for (const [a, b] of [[pPocket, pSaddle], [pSaddle, pNutFront], [pNutFront, pNutBack], [pNutBack, pPost]]) {
      const dir = new T.Vector3().subVectors(b, a)
      const len = dir.length()
      const sMesh = new T.Mesh(new T.CylinderGeometry(s.radius, s.radius, len, 8, 1), sMat)
      sMesh.position.copy(a).addScaledVector(dir, 0.5)
      sMesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize())
      segment(sMesh, a, b, pSaddle)
    }
  }

  return group
}
