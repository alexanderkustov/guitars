import { partGroup, tremoloParts } from '../lib/luthierParts.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { carvedBody, armPlane } from '../lib/carvedBody.js'
import { inlineTuners } from '../lib/headstocks.js'
import { bobbinGeometry } from '../lib/pickups.js'
import { stringAction } from '../lib/stringAction.js'
import { createScaleMetrics, buildNeckShaft, buildFretboard, addStringSegments } from '../lib/neckBuilder.js'
import { createDecalMesh, addStrapPin, addDomeKnob, createScrewGeometry, sampleBodyRim } from '../lib/hardware.js'
import {
  heightCanvasToNormalTexture,
  createNoise2D,
  getLacquerMicroMaps,
  getKnurledMetalNormalMap,
  getPebbledPlasticMaps,
  applyFlamedChatoyanceShader,
  createBlackPlasticMaterial,
  createMetalMaterial,
  createPlasticMaterial,
  createContactShadow,
  mulberry32
} from '../lib/materials.js'

// ============================================================================
// ERNIE BALL MUSIC MAN JASON RICHARDSON SIGNATURE CUTLASS 6 — MAJORA PURPLE
// Build Code: 809-EL2-R1-00-CS-WG (Majora Purple, Roasted Maple, Gold Hardware)
// - 648mm (25.5") scale, 43.0mm nut, 56.9mm at 24th fret, 381mm (15") radius,
//   24 medium jumbo stainless steel frets
// - Offset double-cutaway Alder body (41.5mm thick) with Buckeye Burl top,
//   JP7-style forearm contour with natural scraped wood edge reveal, deep
//   sweeping JP7-style rear belly/rib contour, deeply scooped lower cutaway,
//   translucent Majora Purple berry-plum alder back with dark burst perimeter
// - Roasted heavily-flamed maple neck (gunstock oil & wax), matching fretboard
//   (wide double white dots at 12 & 24, spoke-wheel truss adjuster) & 4+2
//   headstock (158mm) with Music Man / Cutlass logos & gold Schaller locking
// - Direct-mount Custom Music Man white humbuckers with gold polepieces,
//   gold Custom Music Man floating tremolo with curved rear shroud & push-in arm,
//   gold 3-way toggle, 2 knurled gold push/push dome knobs (20dB boost / split)
// - Matte black 5-bolt Artist Series signed neck plate w/ gold bolts, matte
//   black slotted tremolo cover, control cavity cover & horizontal 9V box
// ============================================================================

const BODY_THICK = 0.0415
const BODY_ROLL = 0.0095
const NUT_W = 0.043
const FB_END_W = 0.0569
const FB_BASE_Z = 0.0056
const {
  bridgeY: BRIDGE_Y,
  nutY: NUT_Y,
  fbEndY: FB_END_Y,
  fretY,
  neckWidthAtY,
  fbSurfaceZ
} = createScaleMetrics({
  scale: 0.648,
  bridgeY: -0.154,
  nutW: NUT_W,
  fbEndW: FB_END_W,
  frets: 24,
  fbEndMargin: 0.0065,
  radius: 0.381,
  fbBaseZ: FB_BASE_Z,
  fbCrown: 0.0020
})

// Offset Jason Richardson Cutlass 6 flat-face outline (mm; +9.5mm edge roll)
const CUTLASS_OUTLINE_MM = [
  [-26, 72], [4, 75], [20, 68], [23, 52], [25, 28], [28, 15],
  // Deeply scooped Richardson lower (treble) cutaway + sleek outward-leaning horn
  [38, 2], [52, -3], [68, -2], [84, 5], [96, 17], [105, 32],
  [113, 48], [119, 53], [125, 49], [127, 36], [125, 18], [120, 0],
  [113, -20], [108, -42], [108, -58], [114, -84],
  // Offset lower treble bout extending smoothly toward the tail
  [128, -116], [143, -152], [151.5, -186], [152.5, -214], [147, -242],
  [133, -266], [111, -283], [81, -295], [43, -300],
  [4, -298], [-36, -291], [-74, -278], [-106, -258], [-130, -234],
  [-145, -206], [-149, -178], [-142, -144], [-127, -104], [-109, -66],
  [-100.5, -36], [-104, -6], [-114, 28],
  // Full rounded upper bass horn & cutaway
  [-124, 64], [-127.5, 92], [-124, 118], [-115, 136], [-106, 140],
  [-98, 133], [-96, 112], [-92, 86], [-82, 68], [-66, 56],
  [-48, 53], [-35, 60]
]

// JP7-style sculpted forearm scoop on the upper bass bout
function forearmDrop(x, y) {
  const d = 0.166 - Math.hypot((x + 0.222) * 1.04, (y + 0.274) * 0.92)
  return armPlane(d, 0.011, 0.19)
}

// Sweeping JP7-style rear belly/rib contour across the bass waist & bouts,
// plus subtle lower-horn cutaway relief for 24th-fret hand clearance
function rearContourLift(x, y) {
  const dBelly = 1 - Math.hypot((x + 0.192) / 0.142, (y + 0.072) / 0.172)
  const belly = 0.0165 * T.MathUtils.smoothstep(dBelly, 0.0, 0.52)
  const dHorn = 1 - Math.hypot((x - 0.058) / 0.036, (y - 0.016) / 0.034)
  const hornRelief = 0.0032 * T.MathUtils.smoothstep(dHorn, 0.0, 0.85)
  return belly + hornRelief
}

function silhouette(points, depth, bevel = 0.5) {
  const path = new T.CatmullRomCurve3(points.map(([x, y]) => new T.Vector3(x / 1000, y / 1000, 0)), true)
  const shape = new T.Shape(path.getPoints(points.length * 5).slice(0, -1).map(p => new T.Vector2(p.x, p.y)))
  const geo = new T.ExtrudeGeometry(shape, {
    depth: (depth - 2 * bevel) / 1000,
    bevelThickness: bevel / 1000,
    bevelSize: bevel / 1000,
    bevelSegments: 4,
    curveSegments: 1
  })
  geo.translate(0, 0, (bevel - depth) / 1000)
  geo.computeBoundingBox()
  const { min, max } = geo.boundingBox
  const { position, uv } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, (position.getX(i) - min.x) / (max.x - min.x), (position.getY(i) - min.y) / (max.y - min.y))
  }
  return geo
}

// Dense outer perimeter polygon (in metres) + exact point-to-segment distance
// grid so perimeter bursts and the forearm natural wood line are laser-smooth.
function buildEdgeDistanceSampler(outlineMm, rollM, bodyMin, bodyMax) {
  const spline = new T.CatmullRomCurve3(outlineMm.map(([x, y]) => new T.Vector3(x * 0.001, y * 0.001, 0)), true)
  const pts = spline.getSpacedPoints(240).slice(0, -1)
  const n = pts.length
  const poly = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) {
    const prev = pts[(i + n - 1) % n]
    const next = pts[(i + 1) % n]
    let nx = next.y - prev.y
    let ny = -(next.x - prev.x)
    const len = Math.hypot(nx, ny) || 1
    nx /= len; ny /= len
    poly[i * 2] = pts[i].x - nx * rollM
    poly[i * 2 + 1] = pts[i].y - ny * rollM
  }
  let maxX = -Infinity
  for (let i = 0; i < n; i++) if (poly[i * 2] > maxX) maxX = poly[i * 2]
  if (maxX < 0.155) {
    for (let i = 0; i < n; i++) {
      const prev = pts[(i + n - 1) % n]
      const next = pts[(i + 1) % n]
      let nx = next.y - prev.y
      let ny = -(next.x - prev.x)
      const len = Math.hypot(nx, ny) || 1
      nx /= len; ny /= len
      poly[i * 2] = pts[i].x + nx * rollM
      poly[i * 2 + 1] = pts[i].y + ny * rollM
    }
  }

  // Exact point-to-segment distance for smooth continuous contour lines
  const distToPoly = (px, py) => {
    let minD2 = Infinity
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const ax = poly[i * 2], ay = poly[i * 2 + 1]
      const bx = poly[j * 2], by = poly[j * 2 + 1]
      const vx = bx - ax, vy = by - ay
      const l2 = vx * vx + vy * vy
      let t = l2 > 0 ? ((px - ax) * vx + (py - ay) * vy) / l2 : 0
      if (t < 0) t = 0
      else if (t > 1) t = 1
      const dx = px - (ax + t * vx)
      const dy = py - (ay + t * vy)
      const d2 = dx * dx + dy * dy
      if (d2 < minD2) minD2 = d2
    }
    return Math.sqrt(minD2)
  }

  const gN = 256
  const grid = new Float32Array(gN * gN)
  const spanX = bodyMax.x - bodyMin.x
  const spanY = bodyMax.y - bodyMin.y
  for (let gy = 0; gy < gN; gy++) {
    const wy = bodyMin.y + (1 - gy / (gN - 1)) * spanY
    for (let gx = 0; gx < gN; gx++) {
      const wx = bodyMin.x + (gx / (gN - 1)) * spanX
      grid[gy * gN + gx] = distToPoly(wx, wy)
    }
  }

  return (u, vImg) => {
    const fx = Math.max(0, Math.min(gN - 1.001, u * (gN - 1)))
    const fy = Math.max(0, Math.min(gN - 1.001, vImg * (gN - 1)))
    const x0 = Math.floor(fx), y0 = Math.floor(fy)
    const tx = fx - x0, ty = fy - y0
    const i00 = y0 * gN + x0
    const a = grid[i00] * (1 - tx) + grid[i00 + 1] * tx
    const b = grid[i00 + gN] * (1 - tx) + grid[i00 + gN + 1] * tx
    return a * (1 - ty) + b * ty
  }
}

// ============================================================================
// 1. PROCEDURAL PBR TEXTURES
//    - Majora Purple Buckeye Burl Top (deep obsidian voids, smoky dusty-mauve
//      burl clusters, purple-black perimeter burst & crisp forearm wood seam)
//    - Translucent Majora Purple Alder Back (vivid berry-plum alder grain,
//      bold cathedral contour rings across the belly scoop & dark burst edge)
//    - Roasted Heavily-Flamed Maple (golden-caramel tiger flame for fretboard,
//      headstock & warm oil-finished neck shaft)
// ============================================================================

function createMajoraPurpleBurlTextures(bodyMin, bodyMax, sampleEdge) {
  const w = 1024, h = 1024
  const dCanvas = document.createElement('canvas')
  dCanvas.width = w; dCanvas.height = h
  const ctx = dCanvas.getContext('2d')

  const hCanvas = document.createElement('canvas')
  hCanvas.width = w; hCanvas.height = h
  const hCtx = hCanvas.getContext('2d')

  const fbmA = createNoise2D(51011, 10)
  const fbmB = createNoise2D(88241, 16)
  const fbmC = createNoise2D(33907, 28)
  const fbmD = createNoise2D(19477, 8)
  const rand = mulberry32(6162022)

  const spanX = bodyMax.x - bodyMin.x
  const spanY = bodyMax.y - bodyMin.y
  const img = ctx.createImageData(w, h)
  const hImg = hCtx.createImageData(w, h)
  const dst = img.data, hDst = hImg.data

  const islandMask = new Uint8Array(w * h)

  for (let y = 0; y < h; y++) {
    const vImg = y / h
    const vUv = 1 - vImg
    const wy = bodyMin.y + vUv * spanY
    for (let x = 0; x < w; x++) {
      const u = x / w
      const wx = bodyMin.x + u * spanX

      // Organic non-repeating domain-warped FBM for gnarled buckeye burl
      // (no mirror crease down the centerline!)
      const wx1 = fbmA(u * 1.45, vUv * 1.45, 4) - 0.5
      const wy1 = fbmB(u * 1.45 + 0.37, vUv * 1.45 + 0.19, 4) - 0.5
      const wu = u + wx1 * 0.28
      const wv = vUv + wy1 * 0.28

      const wx2 = fbmB(wu * 2.5, wv * 2.5, 4) - 0.5
      const wy2 = fbmC(wu * 2.5 + 0.23, wv * 2.5 + 0.41, 4) - 0.5
      const swirl = fbmA(wu * 3.0 + wx2 * 0.25, wv * 3.0 + wy2 * 0.25, 5)
      const fine = fbmC(wu * 7.4 + wy2 * 0.15, wv * 7.4 - wx2 * 0.15, 3)

      // Dramatic large organic obsidian-black buckeye voids (~35% of surface,
      // including an authentic dark void pocket between neck & bridge pickups)
      const voidField = fbmD(u * 1.25 + wx1 * 0.24, vUv * 1.45 + wy1 * 0.24, 4)
      const voidDetail = fbmB(u * 2.9 + wx2 * 0.18, vUv * 2.9 + wy2 * 0.18, 3)
      const centerVoidBias = 0.08 * Math.exp(-(((wx - 0.015) / 0.075) ** 2 + ((wy + 0.068) / 0.070) ** 2))
      const voidRaw = voidField * 0.72 + voidDetail * 0.28 - centerVoidBias
      const woodIsland = T.MathUtils.smoothstep(voidRaw, 0.40, 0.50)

      // Swirling cellular burl figure inside lighter wood islands
      const ridge = Math.sin(swirl * 19.5 + fine * 5.0) * 0.5 + 0.5
      const crinkle = Math.pow(ridge * 0.60 + fine * 0.40, 1.05)
      const fissure = T.MathUtils.smoothstep(Math.abs(swirl - 0.48), 0.0, 0.045)

      // Rich high-contrast Majora Purple palette (matches reference front photo):
      // - Deep obsidian-plum voids: rgb(14, 7, 16)
      // - Rich aubergine midtones: rgb(68, 28, 72)
      // - Luminous dusty rose-mauve / orchid-blush burl highlights: rgb(186, 126, 146)
      const mauveMix = T.MathUtils.smoothstep(fbmB(u * 1.5 + 0.4, vUv * 1.6, 3), 0.30, 0.68)
      const violetZone = T.MathUtils.smoothstep(wy, -0.04, 0.085) * 0.65

      let r = T.MathUtils.lerp(48, 152, crinkle)
      let g = T.MathUtils.lerp(20, 82, crinkle)
      let b = T.MathUtils.lerp(62, 138, crinkle)

      // Warm dusty rose-mauve burl wood clusters (vivid contrast against black voids!)
      const mr = T.MathUtils.lerp(72, 194, crinkle)
      const mg = T.MathUtils.lerp(36, 128, crinkle)
      const mb = T.MathUtils.lerp(52, 144, crinkle)
      r = T.MathUtils.lerp(r, mr, mauveMix * 0.76)
      g = T.MathUtils.lerp(g, mg, mauveMix * 0.76)
      b = T.MathUtils.lerp(b, mb, mauveMix * 0.76)

      // Luminous royal amethyst-violet glow around upper & lower cutaways/horns
      r = T.MathUtils.lerp(r, r * 0.86 + 18, violetZone)
      g = T.MathUtils.lerp(g, g * 0.68, violetZone)
      b = T.MathUtils.lerp(b, Math.min(255, b * 1.28 + 26), violetZone)

      // Carve crisp obsidian-black voids & dark spalt fissures
      const darkFloor = 0.11 + 0.89 * (woodIsland * (0.26 + 0.74 * fissure))
      r = T.MathUtils.lerp(13, r, darkFloor)
      g = T.MathUtils.lerp(7, g, darkFloor)
      b = T.MathUtils.lerp(15, b, darkFloor)

      // Smooth silhouette-following royal-violet -> obsidian-black perimeter burst
      const edgeDist = sampleEdge(u, vImg)
      const outerViolet = 1 - T.MathUtils.smoothstep(edgeDist, 0.011, 0.034)
      const outerBlack = 1 - T.MathUtils.smoothstep(edgeDist, 0.002, 0.017)
      r = T.MathUtils.lerp(r, r * 0.64 + 14, outerViolet * 0.56)
      g = T.MathUtils.lerp(g, g * 0.40, outerViolet * 0.66)
      b = T.MathUtils.lerp(b, Math.min(255, b * 1.08 + 18), outerViolet * 0.56)

      r = T.MathUtils.lerp(r, 18, outerBlack * 0.88)
      g = T.MathUtils.lerp(g, 8, outerBlack * 0.90)
      b = T.MathUtils.lerp(b, 26, outerBlack * 0.86)

      // Razor-smooth natural warm caramel wood seam tracing the forearm contour bevel
      const dropVal = forearmDrop(wx, wy)
      if (dropVal > 0.0014 && wx < -0.045 && wy < -0.085) {
        const armStrength = T.MathUtils.smoothstep(dropVal, 0.0018, 0.0056)
        const stripe = 1 - T.MathUtils.smoothstep(Math.abs(edgeDist - 0.0046), 0.00055, 0.00165)
        const reveal = armStrength * stripe
        if (reveal > 0.001) {
          const grainMod = 0.93 + fine * 0.14
          r = T.MathUtils.lerp(r, 212 * grainMod, reveal)
          g = T.MathUtils.lerp(g, 150 * grainMod, reveal)
          b = T.MathUtils.lerp(b, 94 * grainMod, reveal)
        }
      }

      const idx = (y * w + x) * 4
      dst[idx] = Math.max(0, Math.min(255, Math.round(r)))
      dst[idx + 1] = Math.max(0, Math.min(255, Math.round(g)))
      dst[idx + 2] = Math.max(0, Math.min(255, Math.round(b)))
      dst[idx + 3] = 255

      islandMask[y * w + x] = woodIsland > 0.45 && edgeDist > 0.015 ? 1 : 0

      const hv = Math.round(128 + (crinkle - 0.5) * 20 * woodIsland * fissure)
      hDst[idx] = hDst[idx + 1] = hDst[idx + 2] = hv
      hDst[idx + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  hCtx.putImageData(hImg, 0, 0)

  // Paint gnarled Buckeye Burl pin-eye clusters inside lighter wood islands
  for (let cl = 0; cl < 52; cl++) {
    const cu = 0.08 + rand() * 0.84
    const cv = 0.08 + rand() * 0.84
    const px0 = Math.floor(cu * w), py0 = Math.floor(cv * h)
    if (!islandMask[py0 * w + px0]) continue
    const clusterR = 0.032 + rand() * 0.068
    const eyes = 6 + Math.floor(rand() * 9)
    const warmCluster = rand() < 0.65
    for (let e = 0; e < eyes; e++) {
      const a = rand() * Math.PI * 2
      const dist = Math.sqrt(rand()) * clusterR
      const cx = (cu + Math.cos(a) * dist) * w
      const cy = (cv + Math.sin(a) * dist) * h
      const ix = Math.max(0, Math.min(w - 1, Math.floor(cx)))
      const iy = Math.max(0, Math.min(h - 1, Math.floor(cy)))
      if (!islandMask[iy * w + ix]) continue
      const er = 2.6 + rand() * 7.2

      const grad = ctx.createRadialGradient(cx, cy, 0.4, cx, cy, er)
      grad.addColorStop(0.00, 'rgba(11, 5, 14, 0.90)')
      grad.addColorStop(0.35, warmCluster ? 'rgba(196, 134, 152, 0.52)' : 'rgba(168, 114, 174, 0.46)')
      grad.addColorStop(0.72, 'rgba(34, 14, 38, 0.28)')
      grad.addColorStop(1.00, 'rgba(34, 14, 38, 0.0)')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.ellipse(cx, cy, er, er * (0.62 + rand() * 0.52), rand() * Math.PI, 0, Math.PI * 2)
      ctx.fill()

      hCtx.fillStyle = 'rgba(84, 84, 84, 0.22)'
      hCtx.beginPath()
      hCtx.arc(cx, cy, er * 0.40, 0, Math.PI * 2)
      hCtx.fill()
    }
  }

  const map = new T.CanvasTexture(dCanvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const normalMap = heightCanvasToNormalTexture(hCanvas, 0.45, false)
  return { map, normalMap }
}

// Translucent Majora Purple Alder Back & Sides (matches Image 2 & FINEST MATERIALS!)
function createMajoraPurpleBackTextures(bodyMin, bodyMax, sampleEdge) {
  const w = 1024, h = 1024
  const dCanvas = document.createElement('canvas')
  dCanvas.width = w; dCanvas.height = h
  const ctx = dCanvas.getContext('2d')

  const hCanvas = document.createElement('canvas')
  hCanvas.width = w; hCanvas.height = h
  const hCtx = hCanvas.getContext('2d')

  const fbmGrain = createNoise2D(71429, 10)
  const fbmFine = createNoise2D(91253, 28)
  const rand = mulberry32(8092024)

  const spanX = bodyMax.x - bodyMin.x
  const spanY = bodyMax.y - bodyMin.y
  const img = ctx.createImageData(w, h)
  const hImg = hCtx.createImageData(w, h)
  const dst = img.data, hDst = hImg.data

  for (let y = 0; y < h; y++) {
    const vImg = y / h
    const vUv = 1 - vImg
    const wy = bodyMin.y + vUv * spanY
    for (let x = 0; x < w; x++) {
      const u = x / w
      const wx = bodyMin.x + u * spanX

      // Organic broad alder wood grain ribbons on flat back + bold oval cathedral
      // growth-ring arches slicing across the sweeping JP7-style belly contour!
      const liftVal = rearContourLift(wx, wy)
      const warp = (fbmGrain(u * 1.2, vUv * 0.55, 3) - 0.5) * 0.055
      const broadRibbon = Math.sin((u * 9.5 + warp * 4.5) * Math.PI) * 0.5 + 0.5
      const midFiber = fbmGrain(u * 3.0 + warp, vUv * 0.25, 3)
      const fineFiber = fbmFine(u * 8.5 + warp * 1.5, vUv * 0.35, 2)

      // Prominent sweeping oval alder growth-ring arches across the belly scoop
      // (3–4 broad concentric bands directly matching the contoured wood in Image 2!)
      const bellyCoord = Math.hypot((wx + 0.205) / 0.145, (wy + 0.068) / 0.175)
      const ringWave = Math.sin(bellyCoord * 15.0 + liftVal * 150.0 + warp * 5.0) * 0.5 + 0.5
      const ringArch = Math.pow(ringWave, 1.35)

      const contourMask = T.MathUtils.smoothstep(liftVal, 0.0004, 0.0055)
      const flatGrain = 0.72 + broadRibbon * 0.12 + midFiber * 0.18 + fineFiber * 0.08
      const contourGrain = 0.50 + ringArch * 0.50 + fineFiber * 0.08
      const grainShade = T.MathUtils.lerp(flatGrain, contourGrain, contourMask * 0.90)

      // Vivid translucent berry-magenta / royal plum alder back (Image 2 RGBs)
      let r = 152 * grainShade
      let g = 20 * grainShade
      let b = 96 * grainShade

      // Warm dusty-rose alder heartwood shift across the contoured belly bevel
      const bevelTone = contourMask * (0.48 + 0.44 * ringArch)
      r = T.MathUtils.lerp(r, 162 * grainShade, bevelTone)
      g = T.MathUtils.lerp(g, 66 * grainShade, bevelTone)
      b = T.MathUtils.lerp(b, 86 * grainShade, bevelTone)

      // Subtle two-piece center seam variation
      const plankShift = u > 0.505 ? 0.95 : 1.03
      r *= plankShift; g *= plankShift; b *= plankShift

      // Deep glossy obsidian plum-black perimeter burst hugging horns, waist & rim
      const edgeDist = sampleEdge(u, vImg)
      const outerBurst = 1 - T.MathUtils.smoothstep(edgeDist, 0.015, 0.044)
      const deepRim = 1 - T.MathUtils.smoothstep(edgeDist, 0.004, 0.022)

      r = T.MathUtils.lerp(r, r * 0.44, outerBurst * 0.76)
      g = T.MathUtils.lerp(g, g * 0.22, outerBurst * 0.82)
      b = T.MathUtils.lerp(b, b * 0.54, outerBurst * 0.70)

      r = T.MathUtils.lerp(r, 14, deepRim * 0.92)
      g = T.MathUtils.lerp(g, 3, deepRim * 0.94)
      b = T.MathUtils.lerp(b, 19, deepRim * 0.90)

      const idx = (y * w + x) * 4
      dst[idx] = Math.max(0, Math.min(255, Math.round(r)))
      dst[idx + 1] = Math.max(0, Math.min(255, Math.round(g)))
      dst[idx + 2] = Math.max(0, Math.min(255, Math.round(b)))
      dst[idx + 3] = 255

      const hv = Math.round(128 + (grainShade - 0.86) * 14)
      hDst[idx] = hDst[idx + 1] = hDst[idx + 2] = hv
      hDst[idx + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  hCtx.putImageData(hImg, 0, 0)

  // Subtle vertical alder pores
  for (let i = 0; i < 3600; i++) {
    const px = rand() * w
    const py = rand() * h
    const len = 8 + rand() * 28
    ctx.fillStyle = `rgba(26, 3, 20, ${0.05 + rand() * 0.10})`
    ctx.fillRect(px, py, 0.85, len)
  }

  const map = new T.CanvasTexture(dCanvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const normalMap = heightCanvasToNormalTexture(hCanvas, 0.25, false)
  return { map, normalMap }
}

// Roasted Heavily-Flamed Maple (warm toasted caramel-honey tiger flame)
function createRoastedFlamedMapleTextures({ base = '#b57442', lightRgb = [242, 184, 122], darkRgb = [82, 40, 18], seed = 42117 } = {}) {
  const w = 512, h = 1024
  const dCanvas = document.createElement('canvas')
  dCanvas.width = w; dCanvas.height = h
  const ctx = dCanvas.getContext('2d')

  const hCanvas = document.createElement('canvas')
  hCanvas.width = w; hCanvas.height = h
  const hCtx = hCanvas.getContext('2d')

  const rand = mulberry32(seed)

  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)
  hCtx.fillStyle = '#808080'
  hCtx.fillRect(0, 0, w, h)

  // Tight, high-contrast roasted tiger-flame curls perpendicular to neck axis
  for (let y = 0; y < h; y += 2) {
    const wave =
      Math.sin(y * 0.165) * 0.56 +
      Math.sin(y * 0.34 + 1.1) * 0.28 +
      Math.cos(y * 0.075 + 0.4) * 0.16
    const bend = Math.sin(y * 0.028) * 10
    ctx.strokeStyle = wave > 0
      ? `rgba(${lightRgb[0]}, ${lightRgb[1]}, ${lightRgb[2]}, ${wave * 0.48})`
      : `rgba(${darkRgb[0]}, ${darkRgb[1]}, ${darkRgb[2]}, ${-wave * 0.52})`
    ctx.lineWidth = 2.6
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.quadraticCurveTo(w * 0.5, y + bend, w, y + 4)
    ctx.stroke()

    const hv = Math.round(128 + wave * 24)
    hCtx.strokeStyle = `rgb(${hv},${hv},${hv})`
    hCtx.lineWidth = 2.4
    hCtx.stroke()
  }

  // Fine longitudinal maple grain streaks
  for (let i = 0; i < 340; i++) {
    const x = rand() * w
    ctx.strokeStyle = rand() > 0.45
      ? `rgba(${darkRgb[0]}, ${darkRgb[1]}, ${darkRgb[2]}, ${0.07 + rand() * 0.13})`
      : `rgba(${lightRgb[0]}, ${lightRgb[1]}, ${lightRgb[2]}, ${0.06 + rand() * 0.11})`
    ctx.lineWidth = 0.65 + rand() * 1.5
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + (rand() - 0.5) * 10, h * 0.35, x + (rand() - 0.5) * 10, h * 0.7, x, h)
    ctx.stroke()
  }

  const map = new T.CanvasTexture(dCanvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  const normalMap = heightCanvasToNormalTexture(hCanvas, 0.75, true)
  return { map, normalMap }
}

// ============================================================================
// 2. BUILD MUSIC MAN JASON RICHARDSON CUTLASS 6 (MAJORA PURPLE)
// ============================================================================

export function buildRichardsonCutlass() {
  const group = new T.Group()
  group.rotation.set(0.04, -0.18, 0)
  group.position.y = -0.055

  const lacquerMicro = getLacquerMicroMaps()
  const knurlNorm = getKnurledMetalNormalMap()
  const pebbledMaps = getPebbledPlasticMaps()

  // --------------------------------------------------------------------------
  // A. SCULPTED CUTLASS BODY (JP7-STYLE CONTOURS + THIN NATURAL WOOD BINDING)
  // --------------------------------------------------------------------------
  const bodyGeo = carvedBody(CUTLASS_OUTLINE_MM, {
    thickness: BODY_THICK,
    radius: BODY_ROLL,
    backRadius: 0.0105,
    cap: 0.0032,
    drop: forearmDrop,
    lift: rearContourLift
  })
  // carvedBody puts all 8 front roll rings + 1 cap seam ring into group 1.
  // Keep the first 7 front roll rings in group 0 so the Majora Purple burl top
  // wraps smoothly over the front bevel, leaving only the crisp outer rim and
  // 3.2mm cap seam as natural scraped wood binding (visible cleanly on sides).
  if (bodyGeo.groups.length === 3) {
    const faceEnd = bodyGeo.groups[0].count
    const rollAndSeam = bodyGeo.groups[1].count
    const perRing = rollAndSeam / 9
    const split = faceEnd + perRing * 7
    bodyGeo.groups[0].count = split
    bodyGeo.groups[1].start = split
    bodyGeo.groups[1].count = perRing * 2
  }

  const { min: bodyMin, max: bodyMax } = bodyGeo.boundingBox
  const sampleEdge = buildEdgeDistanceSampler(CUTLASS_OUTLINE_MM, BODY_ROLL, bodyMin, bodyMax)
  const burlTex = createMajoraPurpleBurlTextures(bodyMin, bodyMax, sampleEdge)
  const backTex = createMajoraPurpleBackTextures(bodyMin, bodyMax, sampleEdge)
  const roastedBoardTex = createRoastedFlamedMapleTextures({
    base: '#b37141',
    lightRgb: [240, 178, 114],
    darkRgb: [78, 38, 18],
    seed: 42117
  })
  const roastedNeckTex = createRoastedFlamedMapleTextures({
    base: '#c98956',
    lightRgb: [248, 198, 140],
    darkRgb: [108, 56, 26],
    seed: 42199
  })

  // Glass-smooth high-gloss Majora Purple Buckeye Burl top
  const burlTopMat = new T.MeshPhysicalMaterial({
    map: burlTex.map,
    normalMap: burlTex.normalMap,
    normalScale: new T.Vector2(0.06, 0.06),
    roughness: 0.11,
    metalness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.032,
    clearcoatNormalMap: lacquerMicro.normalMap,
    clearcoatNormalScale: new T.Vector2(0.032, 0.032),
    ior: 1.52,
    reflectivity: 0.95
  })

  // Warm caramel natural scraped wood binding edge around upper side rim
  const naturalEdgeMat = new T.MeshPhysicalMaterial({
    color: 0xcc8e54,
    roughness: 0.20,
    clearcoat: 0.94,
    clearcoatRoughness: 0.05
  })

  // Glass-smooth high-gloss translucent Majora Purple alder back & sides
  const purpleBackMat = new T.MeshPhysicalMaterial({
    map: backTex.map,
    normalMap: backTex.normalMap,
    normalScale: new T.Vector2(0.04, 0.04),
    roughness: 0.12,
    metalness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.034,
    clearcoatNormalMap: lacquerMicro.normalMap,
    clearcoatNormalScale: new T.Vector2(0.032, 0.032),
    ior: 1.52,
    reflectivity: 0.94
  })

  // Roasted heavily-flamed maple fretboard & headstock
  const roastedBoardMat = applyFlamedChatoyanceShader(
    new T.MeshPhysicalMaterial({
      map: roastedBoardTex.map,
      normalMap: roastedBoardTex.normalMap,
      normalScale: new T.Vector2(0.26, 0.26),
      roughness: 0.38,
      metalness: 0.0,
      clearcoat: 0.24,
      clearcoatRoughness: 0.30
    }),
    0.18
  )

  // Gunstock oil & hand-rubbed wax roasted figured maple neck back
  const roastedNeckMat = applyFlamedChatoyanceShader(
    new T.MeshPhysicalMaterial({
      map: roastedNeckTex.map,
      normalMap: roastedNeckTex.normalMap,
      normalScale: new T.Vector2(0.22, 0.22),
      roughness: 0.44,
      metalness: 0.0,
      clearcoat: 0.18,
      clearcoatRoughness: 0.36
    }),
    0.16
  )

  // Bright mirror-polished champagne gold matching the Music Man gold hardware
  const goldMat = new T.MeshPhysicalMaterial({
    color: 0xfad87f,
    metalness: 0.96,
    roughness: 0.10,
    clearcoat: 0.28,
    clearcoatRoughness: 0.05
  })
  const knurledGoldMat = goldMat.clone()
  knurledGoldMat.normalMap = knurlNorm
  knurledGoldMat.normalScale = new T.Vector2(0.85, 0.85)
  knurledGoldMat.roughness = 0.16
  const chromeMat = createMetalMaterial('chrome')
  const whiteBobbinMat = createPlasticMaterial(0xf5f6f8, false)
  const blackPlastic = createBlackPlasticMaterial()
  const blackScrewMat = new T.MeshStandardMaterial({ color: 0x33353e, metalness: 0.72, roughness: 0.36 })
  const matteCoverMat = new T.MeshStandardMaterial({
    color: 0x1b1b20,
    roughness: 0.62,
    roughnessMap: pebbledMaps.roughnessMap,
    normalMap: pebbledMaps.normalMap,
    normalScale: new T.Vector2(0.32, 0.32)
  })
  const blackNeckPlateMat = new T.MeshStandardMaterial({
    color: 0x19181d,
    metalness: 0.52,
    roughness: 0.42
  })
  const darkRecessMat = new T.MeshStandardMaterial({ color: 0x07070a, roughness: 0.90 })
  const pinHoleMat = new T.MeshStandardMaterial({ color: 0x383840, roughness: 0.85 })
  const pearlMat = new T.MeshPhysicalMaterial({
    color: 0xf4f3eb,
    roughness: 0.18,
    clearcoat: 0.85,
    iridescence: 0.30
  })
  const woundStringMat = new T.MeshStandardMaterial({ color: 0xcbd0d8, metalness: 0.92, roughness: 0.30 })
  const plainStringMat = new T.MeshStandardMaterial({ color: 0xedf2f8, metalness: 0.98, roughness: 0.14 })

  const screwGeo = createScrewGeometry(0.00145, 0.0009, 12)

  const bodyMesh = new T.Mesh(bodyGeo, [burlTopMat, naturalEdgeMat, purpleBackMat])
  bodyMesh.castShadow = true
  bodyMesh.receiveShadow = true
  group.add(bodyMesh)

  // --------------------------------------------------------------------------
  // B. ROASTED FLAMED MAPLE NECK & 24-FRET BOARD (WIDE 12/24 DOTS, SPOKE WHEEL)
  // --------------------------------------------------------------------------
  group.add(buildNeckShaft({
    yStart: 0.012,
    yEnd: NUT_Y + 0.006,
    widthAtY: neckWidthAtY,
    depthFn: (ty, y) => T.MathUtils.lerp(0.0160, 0.0142, ty) + (1 - T.MathUtils.smoothstep(y, 0.042, 0.110)) * 0.0165,
    material: roastedNeckMat,
    segY: 36,
    segU: 20,
    uvScaleY: 2.2,
    profileExp: 0.76
  }))

  const fbGroup = buildFretboard({
    yStart: FB_END_Y,
    yEnd: NUT_Y,
    widthAtY: neckWidthAtY,
    surfaceZ: fbSurfaceZ,
    baseZ: FB_BASE_Z,
    endCapW: FB_END_W,
    material: roastedBoardMat,
    segY: 28,
    uvScaleY: 2.5,
    frets: 24,
    fretY,
    fretMat: chromeMat,
    fretRadius: 0.00086,
    fretLift: 0.0006,
    fretInset: 0.0005,
    fretSamples: 12,
    dotFrets: [3, 5, 7, 9, 12, 15, 17, 19, 21, 24],
    dotPositions: (n, wMid) => (n % 12 === 0 ? [-wMid * 0.34, wMid * 0.34] : [0]),
    dotMat: pearlMat,
    dotRadius: 0.0027,
    sideDotFrets: [3, 5, 7, 9, 12, 15, 17, 19, 21, 24],
    sideDotMat: pearlMat,
    sideDotZ: FB_BASE_Z * 0.58,
    sideDotDoubleSpacing: 0.0026
  })
  group.add(fbGroup)

  // Music Man heel-mounted spoke-wheel truss rod adjuster (cylinder along Y with radial holes)
  const wheelRecess = new T.Mesh(new RoundedBoxGeometry(0.0125, 0.0075, 0.0022, 2, 0.0018), darkRecessMat)
  wheelRecess.position.set(0, FB_END_Y - 0.0038, 0.0005)
  group.add(wheelRecess)
  const wheel = new T.Mesh(new T.CylinderGeometry(0.0046, 0.0046, 0.0056, 20), chromeMat)
  wheel.position.set(0, FB_END_Y - 0.0038, 0.0016)
  group.add(wheel)
  for (const dx of [-0.0022, 0.0022]) {
    const hole = new T.Mesh(new T.CylinderGeometry(0.00105, 0.00105, 0.0010, 12), darkRecessMat)
    hole.rotation.x = Math.PI / 2
    hole.position.set(dx, FB_END_Y - 0.0038, 0.0059)
    group.add(hole)
  }

  // 43.0mm Black Compensated Music Man Nut
  const nutMesh = new T.Mesh(new RoundedBoxGeometry(NUT_W + 0.0005, 0.0042, 0.0064, 2, 0.0006), blackPlastic)
  nutMesh.position.set(0, NUT_Y + 0.002, FB_BASE_Z + 0.0023)
  fbGroup.add(nutMesh)

  // --------------------------------------------------------------------------
  // C. ICONIC MUSIC MAN 4+2 ROASTED FLAMED MAPLE HEADSTOCK (158mm) + SCHALLER
  // --------------------------------------------------------------------------
  const head = new T.Group()
  head.position.set(0, NUT_Y + 0.003, -0.002)
  group.add(head)

  const headProfile = [
    [-21.5, 0], [-22, 8], [-29, 17], [-36, 26], [-37, 35],
    [-28, 72], [-18, 112], [-11, 134], [-3, 149], [7, 157],
    [18, 157], [28, 150], [33, 138], [32, 124], [24, 114],
    [19, 104], [21, 90], [31, 60], [36, 42], [32, 30],
    [24, 18], [21.5, 0]
  ]
  const headGeo = silhouette(headProfile, 15, 0.7)
  const hUv = headGeo.attributes.uv
  for (let i = 0; i < hUv.count; i++) hUv.setXY(i, hUv.getX(i) * 1.1, hUv.getY(i) * 0.85)
  const headMesh = new T.Mesh(headGeo, roastedBoardMat)
  headMesh.castShadow = true; headMesh.receiveShadow = true
  head.add(headMesh)

  // Smooth transition scoop behind the nut (tucked flush below front headstock plane)
  const nutShelf = new T.Mesh(new RoundedBoxGeometry(0.043, 0.0065, 0.006, 2, 0.0014), roastedBoardMat)
  nutShelf.position.set(0, 0.0012, -0.0032)
  head.add(nutShelf)

  // 4 bass + 2 treble polished gold Schaller M6-IND locking tuners
  const commonTuner = { locking: true, metal: goldMat, wound: woundStringMat, plain: plainStringMat }
  const posts = [
    ...inlineTuners(head, { ...commonTuner, count: 4, start: [-22.5, 36], step: [6.8, 28.5] }),
    ...inlineTuners(head, { ...commonTuner, count: 2, start: [21.5, 52], step: [-5.0, 29.0], reverse: true, wound: plainStringMat })
  ]

  // Authentic ERNIE BALL MUSIC MAN emblem + retro outlined "Cutlass" script (crop_headstock.png)
  const headLogo = createDecalMesh(0.066, 0.146, 512, 1024, (ctx, w, h) => {
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    // Center "ERNIE BALL" + two-player Music Man crest + white "MUSIC MAN"
    ctx.save()
    ctx.translate(w * 0.50, h * 0.62)
    ctx.rotate(-Math.PI / 2)

    ctx.fillStyle = '#1b100b'
    for (const gx of [-152, -124]) {
      ctx.beginPath()
      ctx.arc(gx, -18, 9, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillRect(gx - 8, -7, 16, 26)
      ctx.fillRect(gx - 10, 18, 7, 16)
      ctx.fillRect(gx + 3, 18, 7, 16)
    }

    ctx.font = '700 22px Georgia, serif'
    ctx.fillStyle = '#1d120d'
    ctx.fillText('ERNIE BALL', -16, -22)

    ctx.font = '900 44px Arial, sans-serif'
    ctx.lineWidth = 4
    ctx.strokeStyle = 'rgba(24, 14, 10, 0.60)'
    ctx.strokeText('MUSIC MAN', 18, 12)
    ctx.fillStyle = '#f4f1ea'
    ctx.fillText('MUSIC MAN', 18, 12)
    ctx.restore()

    // Retro outlined italic "Cutlass" script centered on the treble scroll lobe
    ctx.save()
    ctx.translate(w * 0.76, h * 0.185)
    ctx.rotate(-1.08)
    ctx.font = 'italic 700 56px "Snell Roundhand", "Brush Script MT", Georgia, serif'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 11
    ctx.strokeStyle = '#f5f2ea'
    ctx.strokeText('Cutlass', 0, 0)
    ctx.fillStyle = '#24150e'
    ctx.fillText('Cutlass', 0, 0)
    ctx.restore()
  })
  headLogo.position.set(0, 0.078, 0.0005)
  head.add(headLogo)

  // --------------------------------------------------------------------------
  // D. STRING ACTION + WHITE/GOLD CUSTOM MUSIC MAN HUMBUCKERS + GOLD TREMOLO
  // --------------------------------------------------------------------------
  const saddleSpacing = 0.0106
  const nutSpacing = 0.0070
  const action = stringAction({
    count: 6,
    nutSpacing,
    saddleSpacing,
    nutY: () => NUT_Y + 0.002,
    bridgeY: t => BRIDGE_Y - (1 - t) * 0.0025,
    surface: fbSurfaceZ,
    fretHeight: 0.00145,
    bass: 0.00175,
    treble: 0.00140
  })

  // Direct-Mount White Bobbin Custom Music Man Humbuckers (ceramic, gold poles)
  const bobGeo = bobbinGeometry(0.0685, 0.0176, 0.0104)
  for (const [key, py, gap] of [['neckPickup', -0.0275, 0.0024], ['bridgePickup', -0.109, 0.0020]]) {
    const hb = new T.Group()
    hb.userData.luthierPart = key
    hb.position.set(0, py, 0)
    group.add(hb)

    const topHeight = action.pickupTop(py, 0.0185, 0, gap)

    const cav = new T.Mesh(new RoundedBoxGeometry(0.073, 0.039, 0.0024, 2, 0.008), darkRecessMat)
    cav.position.z = 0.0002; hb.add(cav)
    for (const ex of [-0.038, 0.038]) {
      const ear = new T.Mesh(new T.CylinderGeometry(0.0068, 0.0068, 0.0022, 18), blackPlastic)
      ear.rotation.x = Math.PI / 2
      ear.position.set(ex, 0, 0.0010); hb.add(ear)
      const mScrew = new T.Mesh(screwGeo, goldMat)
      mScrew.position.set(ex, 0, 0.0024); hb.add(mScrew)
    }

    for (const dy of [-0.0091, 0.0091]) {
      const bob = new T.Mesh(bobGeo, whiteBobbinMat)
      bob.position.set(0, dy, topHeight - 0.0052)
      bob.castShadow = true; bob.receiveShadow = true
      hb.add(bob)

      for (let i = 0; i < 6; i++) {
        const px = (i - 2.5) * 0.0101
        const pole = new T.Mesh(new T.CylinderGeometry(0.00255, 0.00255, 0.0012, 18), goldMat)
        pole.rotation.x = Math.PI / 2
        pole.position.set(px, dy, topHeight + 0.0002)
        hb.add(pole)

        // Subtle delicate bobbin winding pinholes between poles 1-2, 2-3, 4-5, 5-6
        if (i === 0 || i === 1 || i === 3 || i === 4) {
          const pin = new T.Mesh(new T.CylinderGeometry(0.00048, 0.00048, 0.0003, 10), pinHoleMat)
          pin.rotation.x = Math.PI / 2
          pin.position.set(px + 0.00505, dy, topHeight + 0.0001)
          hb.add(pin)
        }
      }
    }
  }

  // Polished Gold Custom Music Man Floating Tremolo (sleek D-curved rear shroud!)
  const tremGroup = new T.Group()
  tremGroup.position.set(0.003, BRIDGE_Y, 0)
  group.add(tremGroup)
  const trem = tremoloParts(group, tremGroup, 0.014, 0.0068)

  const tremAO = createContactShadow(0.118, 0.098, 0.58)
  tremAO.position.set(0, -0.016, 0.0002); trem.mounts.add(tremAO)

  const routShape = new T.Shape()
  routShape.moveTo(-0.044, 0.025)
  routShape.lineTo(0.046, 0.025)
  routShape.quadraticCurveTo(0.050, 0.025, 0.050, 0.019)
  routShape.lineTo(0.047, -0.036)
  routShape.quadraticCurveTo(0.045, -0.056, 0.024, -0.060)
  routShape.quadraticCurveTo(0.000, -0.063, -0.024, -0.060)
  routShape.quadraticCurveTo(-0.045, -0.056, -0.047, -0.036)
  routShape.lineTo(-0.048, 0.019)
  routShape.quadraticCurveTo(-0.048, 0.025, -0.044, 0.025)
  const rout = new T.Mesh(new T.ExtrudeGeometry(routShape, { depth: 0.0018, bevelEnabled: false }), darkRecessMat)
  rout.position.z = -0.0004
  trem.mounts.add(rout)

  const basePlate = new T.Mesh(new RoundedBoxGeometry(0.088, 0.058, 0.0048, 3, 0.0038), goldMat)
  basePlate.position.set(0, -0.008, 0.0035)
  basePlate.castShadow = true; basePlate.receiveShadow = true
  tremGroup.add(basePlate)

  // Signature smooth D-arch Music Man gold palm-rest rear shroud
  const shroudShape = new T.Shape()
  shroudShape.moveTo(-0.042, -0.015)
  shroudShape.lineTo(0.043, -0.015)
  shroudShape.lineTo(0.041, -0.036)
  shroudShape.quadraticCurveTo(0.039, -0.052, 0.022, -0.055)
  shroudShape.quadraticCurveTo(0.000, -0.058, -0.022, -0.055)
  shroudShape.quadraticCurveTo(-0.039, -0.052, -0.041, -0.036)
  shroudShape.closePath()
  const shroudGeo = new T.ExtrudeGeometry(shroudShape, {
    depth: 0.0066, bevelEnabled: true, bevelSegments: 5, bevelSize: 0.0026, bevelThickness: 0.0030
  })
  const shroud = new T.Mesh(shroudGeo, goldMat)
  shroud.position.set(0, 0, 0.0044)
  shroud.castShadow = true; shroud.receiveShadow = true
  tremGroup.add(shroud)

  for (const px of [-0.035, 0.036]) {
    const post = new T.Mesh(new T.CylinderGeometry(0.0046, 0.0046, 0.0026, 22), goldMat)
    post.rotation.x = Math.PI / 2; post.position.set(px, 0.014, 0.0068); trem.mounts.add(post)
    const hex = new T.Mesh(new T.CylinderGeometry(0.0020, 0.0020, 0.0005, 6), darkRecessMat)
    hex.rotation.x = Math.PI / 2; hex.position.set(px, 0.014, 0.0082); trem.mounts.add(hex)
  }

  const mmBridgeLabel = createDecalMesh(0.038, 0.0095, 512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#7e5f22'
    ctx.font = 'italic 700 62px Georgia, serif'
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText('Music Man', w / 2, h / 2)
  }, { alphaTest: 0.08 })
  mmBridgeLabel.position.set(0, 0.0145, 0.0064)
  tremGroup.add(mmBridgeLabel)

  // Low-profile sleek gold push-in tremolo arm curving cleanly beside toggle switch
  const armCollar = new T.Mesh(new T.CylinderGeometry(0.0046, 0.0050, 0.0052, 20), goldMat)
  armCollar.rotation.x = Math.PI / 2; armCollar.position.set(0.034, -0.016, 0.0110); tremGroup.add(armCollar)
  const armCurve = new T.CatmullRomCurve3([
    new T.Vector3(0.034, -0.016, 0.0125),
    new T.Vector3(0.037, -0.001, 0.023),
    new T.Vector3(0.055, 0.052, 0.026),
    new T.Vector3(0.061, 0.072, 0.027),
    new T.Vector3(0.060, 0.105, 0.027)
  ])
  const tremArm = new T.Mesh(new T.TubeGeometry(armCurve, 28, 0.0023, 14, false), goldMat)
  tremArm.castShadow = true
  tremGroup.add(tremArm)
  const armEnd = new T.Mesh(new T.SphereGeometry(0.0023, 12, 10), goldMat)
  armEnd.position.set(0.060, 0.105, 0.027)
  tremGroup.add(armEnd)

  action.strings.forEach((s, i) => {
    const saddleH = Math.max(0.0042, s.saddleTop - 0.0060)
    const saddle = new T.Mesh(new RoundedBoxGeometry(0.0096, 0.0175, saddleH, 2, 0.0012), goldMat)
    saddle.position.set(s.xBridge, s.yBridge - 0.0045, 0.0060 + saddleH * 0.5)
    saddle.castShadow = true
    trem.hardware.add(saddle)

    for (const dx of [-0.0030, 0.0030]) {
      const hs = new T.Mesh(new T.CylinderGeometry(0.00085, 0.00085, 0.0006, 8), darkRecessMat)
      hs.rotation.x = Math.PI / 2
      hs.position.set(s.xBridge + dx, s.yBridge + 0.0015, s.saddleTop + 0.0002)
      trem.hardware.add(hs)
    }

    addStringSegments(trem.wires, [
      new T.Vector3(s.xBridge, s.yBridge - 0.012, s.zBridge - 0.0024),
      new T.Vector3(s.xBridge, s.yBridge, s.zBridge),
      new T.Vector3(s.xNut, s.yNut, s.zNut),
      posts[i]
    ], s.radius, i < 3 ? woundStringMat : plainStringMat, trem.segment)
  })

  // --------------------------------------------------------------------------
  // E. CONTROLS: GOLD 3-WAY TOGGLE + 2 KNURLED GOLD PUSH/PUSH DOME KNOBS
  // --------------------------------------------------------------------------
  {
    const tx = 0.0815, ty = -0.080
    const tg = new T.Group()
    tg.position.set(tx, ty, 0)
    group.add(tg)

    const washer = new T.Mesh(new T.CylinderGeometry(0.0076, 0.0076, 0.0014, 24), goldMat)
    washer.rotation.x = Math.PI / 2; washer.position.z = 0.0007; tg.add(washer)
    const nut = new T.Mesh(new T.CylinderGeometry(0.0056, 0.0056, 0.0026, 20), knurledGoldMat)
    nut.rotation.x = Math.PI / 2; nut.position.z = 0.0024; tg.add(nut)

    const lever = new T.Group()
    lever.userData.luthierPart = 'pickup'
    lever.position.z = 0.0034
    lever.rotation.x = 0.28
    lever.rotation.y = -0.18
    tg.add(lever)
    const stem = new T.Mesh(new T.CylinderGeometry(0.0022, 0.0016, 0.0135, 16), goldMat)
    stem.rotation.x = Math.PI / 2; stem.position.z = 0.0068; lever.add(stem)
    const tip = new T.Mesh(new T.SphereGeometry(0.0025, 14, 12), goldMat)
    tip.position.z = 0.0136; lever.add(tip)
  }

  for (const [key, kx, ky] of [['volume', 0.106, -0.125], ['tone', 0.125, -0.173]]) {
    const knob = addDomeKnob(group, { pos: [kx, ky, 0], bodyMat: knurledGoldMat, topMat: goldMat, shadowOpacity: 0.54 })
    knob.userData.luthierPart = key
  }

  // --------------------------------------------------------------------------
  // F. BACK HARDWARE (MATTE BLACK ARTIST SERIES 5-BOLT PLATE, SLOTTED TREM
  //    COVER, CONTROL CAVITY COVER, 9V BATTERY BOX, RIM JACK & STRAP PINS)
  // --------------------------------------------------------------------------
  const backZ = -BODY_THICK

  // Sculpted 5-bolt Music Man neck plate (matte black w/ 5 gold bolts & Artist Series graphic)
  const heelPlate = [[-22, 10], [-23, 66], [-17, 77], [-2, 75], [14, 63], [21, 51], [22, 10]]
  const hpMesh = new T.Mesh(silhouette(heelPlate, 2.2, 0.4), blackNeckPlateMat)
  hpMesh.position.z = backZ
  group.add(hpMesh)

  for (const [bx, by] of [[-16.5, 69], [-16.5, 41], [-16.5, 15.5], [16, 15.5], [15.5, 51]]) {
    const bolt = new T.Mesh(new T.CylinderGeometry(0.0040, 0.0040, 0.0011, 18), goldMat)
    bolt.rotation.x = Math.PI / 2
    bolt.position.set(bx / 1000, by / 1000, backZ - 0.0024)
    group.add(bolt)
    const slot = new T.Mesh(new T.CylinderGeometry(0.00105, 0.00105, 0.0004, 6), darkRecessMat)
    slot.rotation.x = Math.PI / 2
    slot.position.set(bx / 1000, by / 1000, backZ - 0.0030)
    group.add(slot)
  }

  // Gold-etched Music Man box logo, Jason Richardson signature & "ARTIST SERIES"
  const neckPlateDecal = createDecalMesh(0.036, 0.056, 384, 576, (ctx, w, h) => {
    ctx.strokeStyle = '#ebd094'
    ctx.fillStyle = '#ebd094'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    ctx.lineWidth = 5.5
    ctx.strokeRect(w * 0.33, h * 0.13, w * 0.34, h * 0.18)
    for (const gx of [w * 0.44, w * 0.56]) {
      ctx.beginPath()
      ctx.arc(gx, h * 0.185, 7.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillRect(gx - 6, h * 0.205, 12, 24)
    }
    ctx.font = '800 20px Arial, sans-serif'
    ctx.fillText('MUSIC MAN', w * 0.5, h * 0.365)

    // Stylized Jason Richardson signature flourish
    ctx.lineWidth = 5.5
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(w * 0.16, h * 0.65)
    ctx.bezierCurveTo(w * 0.25, h * 0.52, w * 0.46, h * 0.50, w * 0.52, h * 0.60)
    ctx.bezierCurveTo(w * 0.56, h * 0.68, w * 0.34, h * 0.72, w * 0.42, h * 0.62)
    ctx.bezierCurveTo(w * 0.54, h * 0.55, w * 0.68, h * 0.56, w * 0.86, h * 0.52)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(w * 0.22, h * 0.69)
    ctx.quadraticCurveTo(w * 0.52, h * 0.63, w * 0.80, h * 0.66)
    ctx.stroke()

    ctx.font = '700 22px Arial, sans-serif'
    ctx.fillText('ARTIST SERIES', w * 0.5, h * 0.82)
  })
  neckPlateDecal.rotation.y = Math.PI
  neckPlateDecal.position.set(0, 0.041, backZ - 0.00235)
  group.add(neckPlateDecal)

  const cover = partGroup(group, 'cover')
  // Matte pebbled black tremolo spring cover with 2 claw slots & 6 string-through slots
  const tremCover = new T.Mesh(new RoundedBoxGeometry(0.090, 0.158, 0.0020, 2, 0.004), matteCoverMat)
  tremCover.position.set(0.002, -0.122, backZ - 0.0008)
  cover.add(tremCover)
  for (const sx of [-0.039, 0.043]) {
    for (const sy of [-0.048, -0.122, -0.196]) {
      const sc = new T.Mesh(screwGeo, blackScrewMat)
      sc.position.set(sx, sy, backZ - 0.0020); cover.add(sc)
    }
  }
  for (const cx of [-0.013, 0.017]) {
    const clawSlot = new T.Mesh(new RoundedBoxGeometry(0.0052, 0.032, 0.0008, 2, 0.0022), darkRecessMat)
    clawSlot.position.set(cx, -0.114, backZ - 0.0019)
    cover.add(clawSlot)
  }
  for (let i = 0; i < 6; i++) {
    const sx = (i - 2.5) * saddleSpacing
    const strSlot = new T.Mesh(new RoundedBoxGeometry(0.0056, 0.0155, 0.0008, 2, 0.0024), darkRecessMat)
    strSlot.position.set(sx, -0.165, backZ - 0.0019)
    cover.add(strSlot)
    const blockBall = new T.Mesh(new T.CylinderGeometry(0.0018, 0.0018, 0.0004, 12), goldMat)
    blockBall.rotation.x = Math.PI / 2
    blockBall.position.set(sx, -0.165, backZ - 0.0021)
    cover.add(blockBall)
  }

  // Tall sculpted matte pebbled black control cavity cover (treble side, Image 2)
  const ctrlOutline = [
    [54, -50], [60, -45], [84, -46], [96, -56], [116, -104],
    [138, -162], [142, -198], [134, -226], [114, -234], [96, -218], [76, -152]
  ]
  const ctrlCover = new T.Mesh(silhouette(ctrlOutline, 1.8, 0.35), matteCoverMat)
  ctrlCover.position.z = backZ
  group.add(ctrlCover)
  for (const [sx, sy] of [[68, -50], [108, -106], [134, -172], [118, -225], [82, -154]]) {
    const sc = new T.Mesh(screwGeo, blackScrewMat)
    sc.position.set(sx / 1000, sy / 1000, backZ - 0.0019); group.add(sc)
  }

  // Horizontal 9V active preamp battery box (below treble side of tremolo cover, Image 2)
  const batX = 0.032, batY = -0.219
  const batFrame = new T.Mesh(new RoundedBoxGeometry(0.072, 0.029, 0.0026, 2, 0.0016), matteCoverMat)
  batFrame.position.set(batX, batY, backZ - 0.0010)
  group.add(batFrame)
  const batRecess = new T.Mesh(new RoundedBoxGeometry(0.058, 0.022, 0.0014, 2, 0.0008), darkRecessMat)
  batRecess.position.set(batX, batY, backZ - 0.0021)
  group.add(batRecess)
  const batDoor = new T.Mesh(new RoundedBoxGeometry(0.054, 0.019, 0.0012, 2, 0.0006), blackPlastic)
  batDoor.position.set(batX, batY, backZ - 0.0026)
  group.add(batDoor)
  const batLatch = new T.Mesh(new RoundedBoxGeometry(0.006, 0.014, 0.0016, 2, 0.0006), matteCoverMat)
  batLatch.position.set(batX + 0.022, batY, backZ - 0.0031)
  group.add(batLatch)
  for (const sx of [-0.032, 0.032]) {
    for (const sy of [-0.010, 0.010]) {
      const sc = new T.Mesh(screwGeo, blackScrewMat)
      sc.position.set(batX + sx, batY + sy, backZ - 0.0024); group.add(sc)
    }
  }

  // Gold Rim Output Jack flush along the lower treble bout rim
  const jackRim = sampleBodyRim(CUTLASS_OUTLINE_MM, 0.120, -0.268, { rimRadius: BODY_ROLL, outwardSignX: 1 })
  const jackGroup = new T.Group()
  jackGroup.position.set(jackRim.x, jackRim.y, -BODY_THICK * 0.5)
  jackGroup.rotation.set(Math.PI / 2, 0, jackRim.rotZ, 'ZXY')
  group.add(jackGroup)
  const jPlate = new T.Mesh(new RoundedBoxGeometry(0.032, 0.019, 0.0018, 2, 0.0085), goldMat)
  jPlate.position.z = -0.0004; jackGroup.add(jPlate)
  const jNut = new T.Mesh(new T.CylinderGeometry(0.0072, 0.0072, 0.0042, 6), goldMat)
  jNut.rotation.x = Math.PI / 2; jNut.position.z = 0.0018; jackGroup.add(jNut)
  const jHole = new T.Mesh(new T.CylinderGeometry(0.0032, 0.0032, 0.0052, 14), darkRecessMat)
  jHole.rotation.x = Math.PI / 2; jHole.position.z = 0.0024; jackGroup.add(jHole)

  // Gold Strap Pins flush at the upper bass horn tip & tail center
  addStrapPin(group, {
    pos: [-0.106, 0.140 + BODY_ROLL, -BODY_THICK * 0.5],
    rotZ: 0.08,
    material: goldMat,
    capRBot: 0.0040,
    capH: 0.0038
  })
  addStrapPin(group, {
    pos: [0, -0.298 - BODY_ROLL, -BODY_THICK * 0.5],
    rotZ: Math.PI,
    material: goldMat,
    capRBot: 0.0040,
    capH: 0.0038
  })

  return group
}
