import { stringAction } from './stringAction.js'
import { carvedBody } from './carvedBody.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  getLacquerMicroMaps,
  getKnurledMetalNormalMap,
  getBrushedMetalMaps,
  getWoodPBR,
  createMetalMaterial,
  createPlasticMaterial,
  createContactShadow,
  mulberry32
} from './materials.js'

// ============================================================================
// ULTRA-DETAILED KIESEL ZEUS 7-STRING MULTISCALE (ZM7) — PHOTO-MATCHED BUILD
// Matched directly to the user's photo of their Golden-Canary Yellow Kiesel Zeus:
// - Photo-traced Kiesel Zeus compact single-cut silhouette (Tele-inspired upper
//   bass shoulder, tight sensual waist, sleek outward-swept treble horn, smooth
//   continuous bottom contour)
// - TRUE 3D SCULPTED KIESEL ZEUS TOP SLANT (watertight subdivided top deck!):
//   * Dramatic curved bass-side arm & perimeter bevel slant sweeping along the
//     upper shoulder, waist, and flaring 68mm wide across the lower bass bout
//     with a razor-crisp sculpted crease ridge catching studio light!
//   * Sculpted lower-right crescent scoop sloping cleanly down behind the 7
//     Hipshot headless tuners + ergonomic rear belly contour
// - Rich Gloss Golden-Canary / Ferrari Yellow (#f6c404 / #e9b605) with crisp
//   vertical black framed "KIESEL" logo beside the bass side of the neck pocket
// - 7-string 26.5"–25.5" fanned multiscale (Neutral Fret 9 -> exact +12° bridge
//   & pickup slant), jet-black Ebony 24-fret board with Kiesel's exact staggered
//   offset pearloid dots (bass side 3/5/7/9 + double 12; treble side 15/17/19/21
//   + double 24), tung-oil Maple neck, and matte-black headless string lock
// - Dual slanted black Fishman Fluence Modern 7 soapbars (mounting ears +
//   miniature silver FISHMAN logos), slanted black 7-string Hipshot headless
//   bridge with exposed intonation springs & 7 knurled tuners, slanted 5-way
//   blade switch, 2 black dome knobs, sculpted 5-bolt heel & 9V back cavity!
// ============================================================================

const BODY_THICK = 0.044
const SCALE_BASS = 0.6731     // 26.5" low B side (matches photo's exact 11.8°–12.5° pickup/bridge fan!)
const SCALE_TREBLE = 0.6477   // 25.5" high E side
const NEUTRAL_FRET = 9        // Classic Kiesel ergonomic neutral fret
const NUT_W = 0.0485          // 48.5mm 7-string headless nut
const FB_END_W = 0.0642       // 64.2mm at 24th fret
const FB_RADIUS = 0.508       // 20" flat modern Kiesel radius
const FB_BASE_Z = 0.0056
const FB_CROWN = 0.0014

// Reference anchor: place fret 24 centerline cleanly at Y = 0 (matches our photo mm coordinates!)
const FRET_RATIO = n => 1 - Math.pow(2, -n / 12)
const R_NEUTRAL = FRET_RATIO(NEUTRAL_FRET)
const R_24 = FRET_RATIO(24)

// Centerline (u = 0.5) scale length
const SCALE_MID = (SCALE_BASS + SCALE_TREBLE) * 0.5
// Center Y of the neutral fret such that fret 24 centerline is at Y = 0:
const NEUTRAL_Y = SCALE_MID * (R_24 - R_NEUTRAL)

// Exact fanned position Y for fractional width u in [0 (bass left) .. 1 (treble right)] at fret fraction r in [0 (nut) .. 1 (bridge)]
function fanY(u, r) {
  const scale = T.MathUtils.lerp(SCALE_BASS, SCALE_TREBLE, u)
  return NEUTRAL_Y + scale * (R_NEUTRAL - r)
}

function fretYAt(u, n) {
  return fanY(u, FRET_RATIO(n))
}

const NUT_Y_MID = fanY(0.5, 0)
const saddleSpacing = 0.0106
const bridgeSpanX = 6 * saddleSpacing
const bridgeSlope = (fanY(1, 1) - fanY(0, 1)) / bridgeSpanX
const BRIDGE_Y_MID = fanY(0.5, 1) // ~ -0.165m below fret 24 (matches photo!)

function neckWidthAtY(y) {
  const t = T.MathUtils.clamp((NUT_Y_MID - y) / (NUT_Y_MID - 0), 0, 1.06)
  return T.MathUtils.lerp(NUT_W, FB_END_W, t)
}

function fbSurfaceZ(x) {
  const drop = FB_RADIUS - Math.sqrt(Math.max(0.0001, FB_RADIUS * FB_RADIUS - x * x))
  return FB_BASE_Z + FB_CROWN - drop
}

function roundedRectShape(w, h, r) {
  const hw = w * 0.5, hh = h * 0.5
  const cr = Math.min(r, hw, hh)
  const s = new T.Shape()
  s.moveTo(-hw + cr, -hh)
  s.lineTo(hw - cr, -hh)
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr)
  s.lineTo(hw, hh - cr)
  s.quadraticCurveTo(hw, hh, hw - cr, hh)
  s.lineTo(-hw + cr, hh)
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr)
  s.lineTo(-hw, -hh + cr)
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh)
  s.closePath()
  return s
}

// ============================================================================
// 2. PHOTO-TRACED KIESEL ZEUS BODY OUTLINE & SCULPTED SLANT FUNCTIONS
// ============================================================================

// Measured directly from the user's Kiesel Zeus ZM7 photo (mm relative to fret 24 center!)
const ZEUS_OUTLINE_MM = [
  // Neck pocket bass edge -> continuous rounded Tele-style upper bass shoulder
  [-30,   68],
  [-44,   86],
  [-68,   94],
  [-94,   93],
  [-113,  78],
  [-121,  56],
  [-120,  34],
  [-111,  12],
  // Sensual tight bass waist
  [-101, -12],
  [-99,  -30],
  [-105, -56],
  // Wide sweeping lower-left bass bout
  [-121, -88],
  [-136, -120],
  [-143.5,-152],
  [-142, -176],
  [-133, -198],
  [-116, -218],
  [-92,  -232],
  // Smooth continuous bottom contour cradling the Hipshot headless tuners
  [-58,  -243],
  [-20,  -247.5],
  [ 18,  -244.0],
  [ 56,  -237.5],
  [ 88,  -230],
  [114,  -220],
  // Generous offset lower-right treble bout
  [134,  -200],
  [145,  -176],
  [147.5,-152],
  [141,  -126],
  [126,  -98],
  [110,  -68],
  // Tight treble waist sweeping up into sharp outward-splayed Zeus treble horn
  [101,  -36],
  [105,  -12],
  [116,   10],
  [126,   25],
  [125,   33],  // Crisp Zeus treble horn point!
  [115,   32],
  [ 96,   20],
  [ 78,    8],
  [ 63,    6],  // Deep treble cutaway valley
  [ 48,   12],
  [ 36,   26],
  [ 32,   40],
  [ 26,   52],
  [-10,   60]
]

// Cubic Hermite interpolation keeps the bevel slope continuous across samples.
function evalCurve(table, y) {
  if (y >= table[0][0]) return table[0][1]
  const last = table.length - 1
  if (y <= table[last][0]) return table[last][1]
  for (let i = 0; i < last; i++) {
    const [y0, v0] = table[i]
    const [y1, v1] = table[i + 1]
    if (y <= y0 && y >= y1) {
      const [yp, vp] = table[Math.max(0, i - 1)]
      const [yn, vn] = table[Math.min(last, i + 2)]
      const t = (y - y0) / (y1 - y0)
      const m0 = (v1 - vp) / (y1 - yp) * (y1 - y0)
      const m1 = (vn - v0) / (yn - y0) * (y1 - y0)
      return T.MathUtils.lerp(v0, v1, t * t * (3 - 2 * t)) +
        t * (1 - t) * ((1 - t) * m0 - t * m1)
    }
  }
  return table[last][1]
}

// Exact measured curved crease ridge of the Kiesel Zeus bass-side slant (meters: [y, xRidge])
const BASS_RIDGE_TABLE = [
  [ 0.096, -0.056],
  [ 0.082, -0.074],
  [ 0.068, -0.090],
  [ 0.050, -0.096],
  [ 0.020, -0.088],
  [-0.015, -0.076],
  [-0.045, -0.075],
  [-0.078, -0.083],
  [-0.112, -0.092],
  [-0.140, -0.093],
  [-0.165, -0.085],
  [-0.190, -0.071],
  [-0.215, -0.052],
  [-0.238, -0.032],
  [-0.252, -0.018]
]

// Exact outer bass perimeter X vs Y (meters) so slant slope stays uniform & dramatic!
const BASS_OUTER_TABLE = [
  [ 0.096, -0.086],
  [ 0.082, -0.108],
  [ 0.068, -0.118],
  [ 0.050, -0.122],
  [ 0.020, -0.114],
  [-0.015, -0.100],
  [-0.045, -0.102],
  [-0.078, -0.116],
  [-0.112, -0.133],
  [-0.140, -0.142],
  [-0.165, -0.1435],
  [-0.190, -0.137],
  [-0.215, -0.119],
  [-0.238, -0.084],
  [-0.252, -0.036]
]

// Blend overlapping cuts smoothly and leave the uncarved face at zero.
function combineCuts(a, b) {
  const blend = Math.max(0, 0.006 - Math.abs(a - b))
  return Math.max(a, b) + blend * blend / 0.024 * T.MathUtils.smoothstep(Math.min(a, b), 0, 0.003)
}

function zeusTopSlantDrop(x, y) {
  let drop = 0

  // 1. SIGNATURE WIDE BASS-SIDE SLANT BEVEL (upper Tele shoulder -> waist -> huge flared lower arm-carve!)
  const rx = evalCurve(BASS_RIDGE_TABLE, y)
  const ox = evalCurve(BASS_OUTER_TABLE, y)
  if (x < rx) {
    const span = Math.max(0.020, rx - ox)
    const u = T.MathUtils.clamp((rx - x) / span, 0, 1.15)
    // Razor-crisp Kiesel sculpted crease shoulder (first 9% rounds tightly, then clean bold planar slant!)
    const crease = u < 0.09 ? (u * u) / 0.18 : (u - 0.045)
    // Dramatic 17.5mm forearm slant across the wide lower bass bout, sleek 12.2mm slant along shoulder/waist!
    const lowerWeight = 1 - T.MathUtils.smoothstep(y, -0.16, -0.04)
    const maxDepth = T.MathUtils.lerp(0.0122, 0.0175, lowerWeight)
    drop = Math.max(drop, Math.min(maxDepth * 1.06, crease * maxDepth))
  }

  // Also bevel the top curve of the upper bass shoulder (y > 0.072) cleanly into the bass slant
  if (y > 0.070 && x < -0.036) {
    const uTop = T.MathUtils.clamp((y - 0.070) / 0.024, 0, 1)
    const xMask = 1 - T.MathUtils.smoothstep(x, -0.060, -0.036)
    const topDrop = (uTop < 0.12 ? (uTop * uTop) / 0.24 : (uTop - 0.06)) * 0.0115 * xMask
    drop = combineCuts(drop, topDrop)
  }

  // Follow the tilted rear block across all seven tuners and blend the
  // thumb relief into the bass bevel without a hard vertical boundary.
  const side = T.MathUtils.smoothstep(x, -0.091, -0.036) *
    (1 - T.MathUtils.smoothstep(x, 0.059, 0.116))
  const lip = BRIDGE_Y_MID - 0.052 + bridgeSlope * x - 3.8 * x * x
  const scoop = 0.016 * side * T.MathUtils.smoothstep(lip - y, 0, 0.032)
  drop = combineCuts(drop, scoop)

  // 3. Subtle sleek bevel on the sharp treble horn inner cutaway valley
  if (x > 0.045 && y > -0.015) {
    const uHorn = T.MathUtils.clamp((y - (-0.002)) / 0.034, 0, 1)
    const hMask = T.MathUtils.smoothstep(x, 0.042, 0.075) * (1 - T.MathUtils.smoothstep(x, 0.112, 0.130))
    drop = Math.max(drop, uHorn * uHorn * 0.0042 * hMask)
  }

  return drop
}

// Ergonomic rear belly cut on the back face
function zeusBackBellyLift(x, y) {
  const edge = -x - 0.036 - 5.8 * (y + 0.029) ** 2
  return 0.013 * T.MathUtils.smoothstep(edge, 0, 0.084)
}

// ============================================================================
// 3. PROCEDURAL TEXTURES (GOLDEN-CANARY YELLOW, BLACK KIESEL LOGO, FISHMAN, EBONY)
// ============================================================================

function createZeusYellowTexture() {
  const w = 1024, h = 1024
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')

  // Calibrated deep gloss Golden-Canary / Ferrari Yellow under Khronos PBR Neutral
  // (matches photo's rich #edbd05 / #e9b605 without highlight washout!)
  const grad = ctx.createRadialGradient(w * 0.50, h * 0.48, w * 0.06, w * 0.50, h * 0.50, w * 0.65)
  grad.addColorStop(0.0, '#ecb200')
  grad.addColorStop(0.58, '#e6a800')
  grad.addColorStop(1.0, '#d49200')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// Vertical Black Framed "KIESEL" Logo beside the Bass Side of the Neck Pocket (exact photo placement!)
function createKieselBodyLogoTexture() {
  const w = 256, h = 1024
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, w, h)

  ctx.save()
  ctx.translate(w * 0.5, h * 0.5)
  ctx.rotate(-Math.PI / 2) // Reads K-I-E-S-E-L bottom-to-top vertically right beside the neck!

  ctx.strokeStyle = '#10100e'
  ctx.fillStyle = '#10100e'
  ctx.lineWidth = 14

  // Iconic Kiesel crisp rectangular geometric top/bottom framing brackets!
  ctx.beginPath()
  // Top horizontal bar with angled left notch
  ctx.moveTo(-360, -76); ctx.lineTo(355, -76)
  // Bottom horizontal bar
  ctx.moveTo(-340, 76); ctx.lineTo(375, 76)
  // Right end cap vertical ticks
  ctx.moveTo(355, -76); ctx.lineTo(375, -54)
  ctx.moveTo(-360, -76); ctx.lineTo(-340, 76)
  ctx.stroke()

  // Sleek modern wide-tracked geometric "KIESEL" wordmark
  ctx.font = '700 116px "Eurostile", "Futura", "Helvetica Neue", Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.save()
  ctx.scale(1.12, 0.92)
  const letters = ['K', 'I', 'E', 'S', 'E', 'L']
  const xs = [-248, -154, -56, 48, 152, 250]
  for (let i = 0; i < letters.length; i++) {
    ctx.fillText(letters[i], xs[i], 3)
  }
  ctx.restore()

  ctx.restore()
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// Brushed Matte Black-Nickel Fishman Fluence Modern 7 Pickup Cover Texture (with subtle silver "FISHMAN" corner mark!)
function createBlackFishmanCoverTexture() {
  const w = 512, h = 256
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  const rand = mulberry32(70709)

  // Deep charcoal/matte-black brushed anodized soapbar base
  const g = ctx.createLinearGradient(0, 0, w, h)
  g.addColorStop(0.0, '#1e2024')
  g.addColorStop(0.5, '#25282d')
  g.addColorStop(1.0, '#181a1e')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)

  // Fine horizontal brushed grain lines
  for (let i = 0; i < 650; i++) {
    const y = rand() * h
    ctx.strokeStyle = rand() < 0.5
      ? `rgba(255, 255, 255, ${0.018 + rand() * 0.025})`
      : `rgba(0, 0, 0, ${0.06 + rand() * 0.08})`
    ctx.lineWidth = 0.8 + rand() * 0.8
    ctx.beginPath()
    ctx.moveTo(0, y); ctx.lineTo(w, y)
    ctx.stroke()
  }

  // Subtle Fluence signature S-step contour line
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(24, h * 0.36)
  ctx.lineTo(w * 0.42, h * 0.36)
  ctx.bezierCurveTo(w * 0.50, h * 0.36, w * 0.50, h * 0.64, w * 0.58, h * 0.64)
  ctx.lineTo(w - 24, h * 0.64)
  ctx.stroke()

  // Crisp miniature silver "FISHMAN" logo in bottom-right corner (clearly visible in the user's photo!)
  ctx.fillStyle = 'rgba(215, 222, 232, 0.78)'
  ctx.font = '700 22px Arial, Helvetica, sans-serif'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'bottom'
  ctx.fillText('FISHMAN', w - 22, h - 18)

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// Jet-Black Ebony Fretboard Texture with Fine Open Pores
function createJetEbonyTexture() {
  const w = 512, h = 1024
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  const rand = mulberry32(27255)

  ctx.fillStyle = '#18191c'
  ctx.fillRect(0, 0, w, h)

  for (let i = 0; i < 260; i++) {
    const x = rand() * w
    ctx.strokeStyle = rand() < 0.65
      ? `rgba(8, 8, 10, ${0.22 + rand() * 0.30})`
      : `rgba(42, 40, 44, ${0.12 + rand() * 0.16})`
    ctx.lineWidth = 1 + rand() * 6
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + (rand() - 0.5) * 14, h * 0.33, x + (rand() - 0.5) * 14, h * 0.66, x, h)
    ctx.stroke()
  }

  for (let i = 0; i < 6500; i++) {
    ctx.fillStyle = `rgba(5, 5, 7, ${0.28 + rand() * 0.34})`
    ctx.fillRect(rand() * w, rand() * h, 0.7 + rand() * 0.8, 3 + rand() * 16)
  }

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// ============================================================================
// 4. BUILD THE COMPLETE KIESEL ZEUS ZM7 MASTERPIECE
// ============================================================================

export function buildKieselZeus() {
  const group = new T.Group()
  group.rotation.set(0.04, -0.18, 0)
  group.position.y = -0.055

  const yellowTex = createZeusYellowTexture()
  const logoTex = createKieselBodyLogoTexture()
  const fishmanTex = createBlackFishmanCoverTexture()
  const ebonyTex = createJetEbonyTexture()
  const lacquerMicro = getLacquerMicroMaps()
  const brushed = getBrushedMetalMaps()
  const ebonyPBR = getWoodPBR('ebony')
  const maplePBR = getWoodPBR('maple')

  const blackMetal = createMetalMaterial('black')
  const cosmoMetal = createMetalMaterial('cosmo')
  const chromeMat = createMetalMaterial('chrome')
  const knurledBlack = blackMetal.clone()
  knurledBlack.normalMap = getKnurledMetalNormalMap()
  knurledBlack.normalScale = new T.Vector2(0.95, 0.95)

  const blackPlastic = createPlasticMaterial(0x131418, true)
  const darkCavity = new T.MeshStandardMaterial({ color: 0x050608, roughness: 0.90 })
  const pearlDotMat = new T.MeshPhysicalMaterial({
    color: 0xf4f5f2,
    roughness: 0.16,
    metalness: 0.08,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    iridescence: 0.55,
    iridescenceIOR: 1.35
  })

  // Gloss Golden-Canary Yellow Kiesel Body Material
  const yellowBodyMat = new T.MeshPhysicalMaterial({
    map: yellowTex,
    roughness: 0.26,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.068,
    clearcoatNormalMap: lacquerMicro.normalMap,
    clearcoatNormalScale: new T.Vector2(0.06, 0.06),
    ior: 1.5
  })

  // Brushed Matte Black-Nickel Fishman Fluence Modern 7 Cover Material
  const fishmanCoverMat = new T.MeshPhysicalMaterial({
    map: fishmanTex,
    normalMap: brushed.normalMap,
    normalScale: new T.Vector2(0.28, 0.28),
    roughnessMap: brushed.roughnessMap,
    roughness: 0.44,
    metalness: 0.42,
    clearcoat: 0.18,
    clearcoatRoughness: 0.35
  })

  // Tung-Oil Satin Quartersawn Maple Neck
  const tungMapleMat = new T.MeshPhysicalMaterial({
    map: maplePBR.map,
    normalMap: maplePBR.normalMap,
    normalScale: new T.Vector2(0.32, 0.32),
    color: 0xeed9b4,
    roughness: 0.48,
    clearcoat: 0.12,
    clearcoatRoughness: 0.45
  })

  // Jet-Black Ebony Fretboard Material
  const ebonyMat = new T.MeshPhysicalMaterial({
    map: ebonyTex,
    normalMap: ebonyPBR.normalMap,
    normalScale: new T.Vector2(0.45, 0.45),
    roughnessMap: ebonyPBR.roughnessMap,
    roughness: 0.52,
    clearcoat: 0.14,
    clearcoatRoughness: 0.36
  })

  const woundStringMat = new T.MeshStandardMaterial({ color: 0xc8ced7, metalness: 0.92, roughness: 0.30 })
  const plainStringMat = new T.MeshStandardMaterial({ color: 0xedf2f8, metalness: 0.98, roughness: 0.14 })
  const tinyScrewGeo = new T.CylinderGeometry(0.0014, 0.0014, 0.0009, 10)
  tinyScrewGeo.rotateX(Math.PI / 2)

  // --------------------------------------------------------------------------
  // A. WATERTIGHT SUBDIVIDED SCULPTED KIESEL ZEUS BODY WITH TRUE 3D TOP SLANT!
  // --------------------------------------------------------------------------
  const bodyGeo = carvedBody(ZEUS_OUTLINE_MM, {
    thickness: BODY_THICK, radius: 0.0025, drop: zeusTopSlantDrop, lift: zeusBackBellyLift
  })
  const bodyMesh = new T.Mesh(bodyGeo, yellowBodyMat)
  bodyMesh.castShadow = true
  bodyMesh.receiveShadow = true
  group.add(bodyMesh)

  // Vertical Framed Black "KIESEL" Logo right beside the Bass Side of the Neck Pocket (exact photo detail!)
  const kieselLogoPlane = new T.Mesh(
    new T.PlaneGeometry(0.0155, 0.056),
    new T.MeshPhysicalMaterial({
      map: logoTex,
      transparent: true,
      alphaTest: 0.05,
      roughness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      depthWrite: false
    })
  )
  kieselLogoPlane.position.set(-0.0445, 0.036, 0.0004)
  group.add(kieselLogoPlane)

  // --------------------------------------------------------------------------
  // B. 7-STRING MULTISCALE TUNG-OIL MAPLE NECK + JET-BLACK EBONY BOARD + HEADLESS LOCK!
  // --------------------------------------------------------------------------
  // Compute neck & fretboard quad grid following the EXACT fanned top nut & fanned 24th-fret end!
  const fbSegY = 26, fbSegX = 14
  {
    // Neck back shaft (tung-oil maple, clean asymmetrical D-profile tapering into sculpted heel)
    const nPos = [], nUV = [], nIdx = []
    for (let j = 0; j <= fbSegY; j++) {
      const ty = j / fbSegY // 0 = end of board (fret 24 + tongue), 1 = headpiece end beyond nut
      const r = T.MathUtils.lerp(R_24 + 0.016, -0.022, ty)
      const heelBlend = Math.pow(1 - T.MathUtils.clamp(ty * 5.2, 0, 1), 2)
      const neckDepth = T.MathUtils.lerp(0.0162, 0.0138, ty) + heelBlend * 0.014
      for (let i = 0; i <= fbSegX; i++) {
        const u = i / fbSegX
        const y = fanY(u, r)
        const halfW = neckWidthAtY(y) * 0.5
        const theta = Math.PI * u
        const x = -Math.cos(theta) * halfW
        const z = -Math.pow(Math.sin(theta), 0.72) * neckDepth
        nPos.push(x, y, z)
        nUV.push(u, ty * 2.4)
      }
    }
    const stride = fbSegX + 1
    for (let j = 0; j < fbSegY; j++) {
      for (let i = 0; i < fbSegX; i++) {
        const a = j * stride + i, b = a + 1, c = a + stride, d = c + 1
        nIdx.push(a, c, b, b, c, d)
      }
    }
    const neckGeo = new T.BufferGeometry()
    neckGeo.setAttribute('position', new T.Float32BufferAttribute(nPos, 3))
    neckGeo.setAttribute('uv', new T.Float32BufferAttribute(nUV, 2))
    neckGeo.setIndex(nIdx)
    neckGeo.computeVertexNormals()
    const neckMesh = new T.Mesh(neckGeo, tungMapleMat)
    neckMesh.castShadow = true
    group.add(neckMesh)
  }

  // Jet-Black Ebony Fanned Fretboard Top + Side Skirts + End Cap
  const fbGroup = new T.Group()
  group.add(fbGroup)
  {
    const fPos = [], fUV = [], fIdx = []
    for (let j = 0; j <= fbSegY; j++) {
      const ty = j / fbSegY
      const r = T.MathUtils.lerp(R_24 + 0.012, 0.0, ty)
      for (let i = 0; i <= fbSegX; i++) {
        const u = i / fbSegX
        const y = fanY(u, r)
        const halfW = neckWidthAtY(y) * 0.5
        const x = T.MathUtils.lerp(-halfW, halfW, u)
        fPos.push(x, y, fbSurfaceZ(x))
        fUV.push(u, ty)
      }
    }
    const stride = fbSegX + 1
    for (let j = 0; j < fbSegY; j++) {
      for (let i = 0; i < fbSegX; i++) {
        const a = j * stride + i, b = a + 1, c = a + stride, d = c + 1
        fIdx.push(a, b, c, b, d, c)
      }
    }
    const fbGeo = new T.BufferGeometry()
    fbGeo.setAttribute('position', new T.Float32BufferAttribute(fPos, 3))
    fbGeo.setAttribute('uv', new T.Float32BufferAttribute(fUV, 2))
    fbGeo.setIndex(fIdx)
    fbGeo.computeVertexNormals()
    const fbMesh = new T.Mesh(fbGeo, ebonyMat)
    fbMesh.receiveShadow = true
    fbGroup.add(fbMesh)

    // Left & right ebony side skirts
    for (const sideIdx of [0, 1]) {
      const u = sideIdx
      const s = sideIdx === 0 ? -1 : 1
      const sPos = [], sIdx = []
      for (let j = 0; j <= fbSegY; j++) {
        const ty = j / fbSegY
        const r = T.MathUtils.lerp(R_24 + 0.012, 0.0, ty)
        const y = fanY(u, r)
        const x = s * neckWidthAtY(y) * 0.5
        sPos.push(x, y, fbSurfaceZ(x), x, y, 0)
        if (j < fbSegY) {
          const b = j * 2
          if (s > 0) sIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2)
          else sIdx.push(b + 1, b, b + 2, b + 3, b + 1, b + 2)
        }
      }
      const sGeo = new T.BufferGeometry()
      sGeo.setAttribute('position', new T.Float32BufferAttribute(sPos, 3))
      sGeo.setIndex(sIdx)
      sGeo.computeVertexNormals()
      fbGroup.add(new T.Mesh(sGeo, ebonyMat))
    }

    // Slanted 24th-fret bottom end cap
    const rEnd = R_24 + 0.012
    const yL = fanY(0, rEnd), yR = fanY(1, rEnd)
    const xL = -neckWidthAtY(yL) * 0.5, xR = neckWidthAtY(yR) * 0.5
    const endCapPos = [
      xL, yL, fbSurfaceZ(xL), xR, yR, fbSurfaceZ(xR),
      xL, yL, 0, xR, yR, 0
    ]
    const endCapGeo = new T.BufferGeometry()
    endCapGeo.setAttribute('position', new T.Float32BufferAttribute(endCapPos, 3))
    endCapGeo.setIndex([0, 2, 1, 1, 2, 3])
    endCapGeo.computeVertexNormals()
    fbGroup.add(new T.Mesh(endCapGeo, ebonyMat))
  }

  // 24 Fanned Stainless Steel Jumbo Frets (+ zero fret at the headless string lock!)
  for (let n = 0; n <= 24; n++) {
    const r = FRET_RATIO(n)
    const pts = []
    for (let k = 0; k <= 10; k++) {
      const u = k / 10
      const y = fanY(u, r)
      const halfW = neckWidthAtY(y) * 0.5 - 0.0004
      const x = T.MathUtils.lerp(-halfW, halfW, u)
      pts.push(new T.Vector3(x, y, fbSurfaceZ(x) + 0.00055))
    }
    const rad = 0.00082
    fbGroup.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 12, rad, 8, false), chromeMat))
  }

  // KIESEL SIGNATURE STAGGERED OFFSET WHITE PEARLOID DOTS (EXACT PHOTO PATTERN!)
  // Frets 3, 5, 7, 9: Single dot on BASS side (left)
  // Fret 12: DOUBLE side-by-side dots on BASS side (left)
  // Frets 15, 17, 19, 21: Single dot on TREBLE side (right)
  // Fret 24: DOUBLE side-by-side dots on TREBLE side (right)
  const dotGeo = new T.CylinderGeometry(0.0022, 0.0022, 0.0005, 18)
  dotGeo.rotateX(Math.PI / 2)
  function placeFretDot(fretNum, uPos) {
    const rMid = (FRET_RATIO(fretNum - 1) + FRET_RATIO(fretNum)) * 0.5
    const y = fanY(uPos, rMid)
    const halfW = neckWidthAtY(y) * 0.5
    const x = T.MathUtils.lerp(-halfW, halfW, uPos)
    const dot = new T.Mesh(dotGeo, pearlDotMat)
    dot.position.set(x, y, fbSurfaceZ(x) + 0.00018)
    fbGroup.add(dot)
  }
  for (const f of [3, 5, 7, 9]) placeFretDot(f, 0.175)
  placeFretDot(12, 0.145); placeFretDot(12, 0.275) // Exact double bass-side dots at fret 12!
  for (const f of [15, 17, 19, 21]) placeFretDot(f, 0.825)
  placeFretDot(24, 0.725); placeFretDot(24, 0.855) // Exact double treble-side dots at fret 24!

  // Side Luminlay-style dots along bass fretboard edge
  const sideDotGeo = new T.CylinderGeometry(0.0010, 0.0010, 0.0006, 10)
  sideDotGeo.rotateZ(Math.PI / 2)
  for (const f of [3, 5, 7, 9, 12, 15, 17, 19, 21, 24]) {
    const rMid = (FRET_RATIO(f - 1) + FRET_RATIO(f)) * 0.5
    const y = fanY(0, rMid)
    const xEdge = -neckWidthAtY(y) * 0.5 - 0.0002
    for (const dy of (f === 12 || f === 24) ? [-0.0028, 0.0028] : [0]) {
      const sd = new T.Mesh(sideDotGeo, pearlDotMat)
      sd.position.set(xEdge, y + dy, FB_BASE_Z * 0.52)
      fbGroup.add(sd)
    }
  }

  // The locks share the zero fret's slope. Project the string pitch onto
  // the tilted bar so the two outer strings land on their screws as well.
  const nutSpacing = NUT_W * 0.82 / 6
  const nutAng = Math.atan2(fanY(1, 0) - fanY(0, 0), NUT_W)
  const lockPositions = []
  const screwSteel = new T.MeshStandardMaterial({ color: 0x93979c, roughness: 0.29, metalness: 0.62 })
  const hpG = new T.Group()
  hpG.position.set(0, NUT_Y_MID + 0.012, 0)
  hpG.rotation.z = nutAng
  hpG.updateMatrix()
  group.add(hpG)
  const lockWidth = NUT_W / Math.cos(nutAng)
  const endBlock = new T.Mesh(new RoundedBoxGeometry(lockWidth, 0.022, 0.017, 5, 0.005), tungMapleMat)
  endBlock.position.set(0, 0.001, -0.005)
  hpG.add(endBlock)
  const lockBar = new T.Mesh(new RoundedBoxGeometry(lockWidth, 0.016, 0.009, 4, 0.0018), blackMetal)
  lockBar.position.z = 0.007
  lockBar.castShadow = true
  hpG.add(lockBar)
  for (let i = 0; i < 7; i++) {
    const sx = (i - 3) * nutSpacing / Math.cos(nutAng)
    lockPositions.push(new T.Vector3(sx, 0, 0.0078).applyMatrix4(hpG.matrix))
    const seat = new T.Mesh(new T.CylinderGeometry(0.0028, 0.0028, 0.00045, 24), darkCavity)
    seat.rotateX(Math.PI / 2)
    seat.position.set(sx, 0, 0.0115)
    hpG.add(seat)
    const cap = new T.Mesh(new T.CylinderGeometry(0.0023, 0.0024, 0.001, 24), screwSteel)
    cap.rotateX(Math.PI / 2)
    cap.position.set(sx, 0, 0.01185)
    hpG.add(cap)
    const socket = new T.Mesh(new T.CylinderGeometry(0.00125, 0.00125, 0.0002, 6), darkCavity)
    socket.rotateX(Math.PI / 2)
    socket.position.set(sx, 0, 0.01236)
    hpG.add(socket)
  }

  // --------------------------------------------------------------------------
  // C. DUAL SLANTED BLACK FISHMAN FLUENCE MODERN 7-STRING SOAPBAR PICKUPS!
  // --------------------------------------------------------------------------
  const bridgeFanAngle = Math.atan(bridgeSlope)
  const pickupSlantAngle = bridgeFanAngle * 0.90                      // ~ +12.0° (exact 11.6°–12.0° in photo!)

  const setup = stringAction({
    count: 7, nutSpacing, saddleSpacing,
    nutY: x => fanY(0.5 + x / NUT_W, 0), bridgeY: t => fanY(t, 1),
    surface: fbSurfaceZ, fretHeight: 0.00137, zeroFret: true,
    bass: 0.002, treble: 0.0015
  })

  function addSlantedFishman7(yCenter, gap) {
    const top = setup.pickupTop(yCenter, 0.01925, pickupSlantAngle, gap)
    const pg = new T.Group()
    pg.position.set(0, yCenter, 0)
    pg.rotation.z = pickupSlantAngle
    group.add(pg)

    const pAO = createContactShadow(0.114, 0.052, 0.45)
    pAO.position.z = 0.0003
    pg.add(pAO)

    // Direct-mount cavity with visible Kiesel triangular mounting ears on left & right!
    const bodyW = 0.089, bodyH = 0.0385
    const cav = new T.Mesh(
      new T.ExtrudeGeometry(roundedRectShape(bodyW + 0.004, bodyH + 0.004, 0.0045), { depth: 0.0009, bevelEnabled: false }),
      darkCavity
    )
    cav.position.z = -0.0002
    pg.add(cav)

    // Left & right triangular direct-mount tabs + black height adjustment screws (exact photo detail!)
    for (const side of [-1, 1]) {
      const ear = new T.Mesh(new RoundedBoxGeometry(0.011, 0.0155, 0.0055, 2, 0.0025), blackPlastic)
      ear.position.set(side * (bodyW * 0.5 + 0.0038), 0, 0.0032)
      pg.add(ear)
      const screw = new T.Mesh(tinyScrewGeo, blackMetal)
      screw.scale.set(1.3, 1.3, 1.4)
      screw.position.set(side * (bodyW * 0.5 + 0.0050), 0, 0.0064)
      pg.add(screw)
    }

    // Matte brushed black-nickel Fluence soapbar housing
    const soap = new T.Mesh(new RoundedBoxGeometry(bodyW, bodyH, 0.0135, 3, 0.0028), blackMetal)
    soap.position.z = top - 0.0069
    soap.castShadow = true
    soap.receiveShadow = true
    pg.add(soap)

    // Top face plate carrying brushed black-nickel grain + subtle S-contour + miniature silver FISHMAN logo!
    const topCap = new T.Mesh(new T.PlaneGeometry(bodyW - 0.003, bodyH - 0.003), fishmanCoverMat)
    topCap.position.z = top
    pg.add(topCap)
  }

  // Exact measured pickup Y positions relative to fret 24 center: Neck (-20mm), Bridge (-103mm)!
  addSlantedFishman7(-0.020, 0.0026)
  addSlantedFishman7(-0.103, 0.002)

  // --------------------------------------------------------------------------
  // D. SLANTED BLACK ANODIZED 7-STRING HIPSHOT / KIESEL HEADLESS MULTISCALE BRIDGE!
  // --------------------------------------------------------------------------
  const bridgeGroup = new T.Group()
  bridgeGroup.position.set(0, BRIDGE_Y_MID, 0)
  group.add(bridgeGroup)

  // Slanted baseplate + rear tuning block aligned along the exact multiscale angle
  const bridgeTiltG = new T.Group()
  bridgeTiltG.rotation.z = bridgeFanAngle
  bridgeGroup.add(bridgeTiltG)

  const bW = bridgeSpanX + 0.024
  const bAO = createContactShadow(bW + 0.018, 0.092, 0.52)
  bAO.position.set(0, -0.028, 0.0003)
  bridgeTiltG.add(bAO)

  // Machined black anodized baseplate (front saddle tray)
  const basePlate = new T.Mesh(
    new T.ExtrudeGeometry(roundedRectShape(bW, 0.056, 0.0032), {
      depth: 0.0038, bevelEnabled: true, bevelSize: 0.0007, bevelThickness: 0.0007, bevelSegments: 2
    }),
    blackMetal
  )
  basePlate.position.set(0, -0.014, 0.0006)
  basePlate.castShadow = true
  bridgeTiltG.add(basePlate)

  // Signature Hipshot solid stepped angled black rear housing block (prominent matte bar in photo!)
  const rearBlock = new T.Mesh(new RoundedBoxGeometry(bW + 0.002, 0.025, 0.0125, 2, 0.0018), blackMetal)
  rearBlock.position.set(0, -0.044, 0.0072)
  rearBlock.castShadow = true
  bridgeTiltG.add(rearBlock)

  // 7 Individual Machined Black Hipshot Saddles + Exposed Stainless Intonation Springs + 7 Knurled Tuners!
  for (let i = 0; i < 7; i++) {
    const sx = setup.strings[i].xBridge / Math.cos(bridgeFanAngle)

    // Individual grooved saddle block
    const saddle = new T.Mesh(new RoundedBoxGeometry(0.0086, 0.018, 0.0082, 2, 0.0012), blackMetal)
    saddle.position.set(sx, 0.002, setup.strings[i].saddleTop - 0.0041)
    saddle.castShadow = true
    bridgeTiltG.add(saddle)

    // Twin height-adjustment hex grub screws on top of each saddle
    for (const dx of [-0.0026, 0.0026]) {
      const hs = new T.Mesh(new T.CylinderGeometry(0.0009, 0.0009, 0.0020, 6), chromeMat)
      hs.rotation.x = Math.PI / 2; hs.position.set(sx + dx, 0.005, setup.strings[i].saddleTop + 0.0003)
      bridgeTiltG.add(hs)
    }

    // Exposed coiled gunmetal/stainless intonation spring behind each saddle (subtle dark metallic glint!)
    const spring = new T.Mesh(new T.CylinderGeometry(0.00145, 0.00145, 0.018, 10), cosmoMetal)
    spring.position.set(sx, -0.018, 0.0068)
    bridgeTiltG.add(spring)

    // Saddle intonation rail guides
    const rail = new T.Mesh(new T.BoxGeometry(0.0018, 0.022, 0.0042), blackMetal)
    rail.position.set(sx + 0.0048, -0.014, 0.0055)
    bridgeTiltG.add(rail)

    // Iconic protruding Black Knurled Cylindrical Hipshot Tuning Barrel!
    const stem = new T.Mesh(new T.CylinderGeometry(0.0024, 0.0024, 0.008, 12), blackMetal)
    stem.position.set(sx, -0.059, 0.0068)
    bridgeTiltG.add(stem)

    const tuner = new T.Mesh(new T.CylinderGeometry(0.0044, 0.0044, 0.021, 18), knurledBlack)
    tuner.position.set(sx, -0.072, 0.0068)
    tuner.castShadow = true
    bridgeTiltG.add(tuner)
  }

  // --------------------------------------------------------------------------
  // E. FRONT CONTROLS: SLANTED 5-WAY BLADE SWITCH + 2 BLACK DOME KNOBS! (PHOTO!)
  // --------------------------------------------------------------------------
  // 1. Slanted 5-way blade switch above Volume knob (tilted top-left to bottom-right hugging treble curve!)
  const swG = new T.Group()
  swG.position.set(0.098, -0.098, 0)
  swG.rotation.z = 0.72 // Parallel to the curved lower-right bout edge (exact photo angle!)
  group.add(swG)

  const swSlot = new T.Mesh(new T.BoxGeometry(0.0028, 0.036, 0.0012), darkCavity)
  swSlot.position.z = 0.0005
  swG.add(swSlot)
  for (const sy of [-0.021, 0.021]) {
    const sc = new T.Mesh(tinyScrewGeo, blackMetal)
    sc.position.set(0, sy, 0.0008)
    swG.add(sc)
  }
  const swBlade = new T.Mesh(new T.BoxGeometry(0.0016, 0.0048, 0.015), blackMetal)
  swBlade.position.set(0, 0.005, 0.008)
  swBlade.rotation.x = -0.22
  swG.add(swBlade)
  const swTip = new T.Mesh(new RoundedBoxGeometry(0.0054, 0.0082, 0.0125, 2, 0.0022), blackPlastic)
  swTip.position.set(0, 0.0075, 0.0165)
  swTip.rotation.x = -0.22
  swTip.castShadow = true
  swG.add(swTip)

  // 2. Two Black Knurled Metal Dome Knobs (Master Volume + Master Tone push/pull — exact photo positions!)
  function addBlackDomeKnob(x, y) {
    const kg = new T.Group()
    kg.position.set(x, y, 0)
    const kAO = createContactShadow(0.028, 0.028, 0.48)
    kAO.position.z = 0.0003
    kg.add(kAO)
    const cyl = new T.Mesh(new T.CylinderGeometry(0.0096, 0.0099, 0.0138, 28), knurledBlack)
    cyl.rotation.x = Math.PI / 2; cyl.position.z = 0.0072; cyl.castShadow = true
    kg.add(cyl)
    const dome = new T.Mesh(
      new T.SphereGeometry(0.0096, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.44),
      blackMetal
    )
    dome.rotation.x = Math.PI / 2; dome.scale.set(1, 1, 0.34); dome.position.z = 0.0140
    kg.add(dome)
    group.add(kg)
  }
  addBlackDomeKnob(0.086, -0.130) // Volume knob
  addBlackDomeKnob(0.102, -0.181) // Tone knob (push/pull voicing)

  // Side Recessed Black Output Jack (lower-right rim below Tone knob, visible in photo!)
  const jackG = new T.Group()
  jackG.position.set(0.137, -0.200, -BODY_THICK * 0.5)
  jackG.rotation.set(0, Math.PI / 2, -0.58, 'ZYX')
  group.add(jackG)
  const jRim = new T.Mesh(new T.CylinderGeometry(0.0082, 0.0082, 0.0024, 18), blackMetal)
  jRim.rotation.x = Math.PI / 2; jackG.add(jRim)
  const jHole = new T.Mesh(new T.CylinderGeometry(0.0036, 0.0036, 0.0032, 12), darkCavity)
  jHole.rotation.x = Math.PI / 2; jHole.position.z = 0.0006; jackG.add(jHole)

  // Black Strap Pins (top of Tele upper bass shoulder + bottom edge below bridge, matching photo!)
  function addStrapPin(pos, rotZ) {
    const sp = new T.Group()
    sp.position.set(...pos); sp.rotation.z = rotZ
    const stem = new T.Mesh(new T.CylinderGeometry(0.0038, 0.003, 0.0075, 14), blackMetal)
    stem.position.y = 0.004; sp.add(stem)
    const cap = new T.Mesh(new T.CylinderGeometry(0.0066, 0.0058, 0.003, 16), blackMetal)
    cap.position.y = 0.0085; sp.add(cap)
    group.add(sp)
  }
  addStrapPin([-0.082, 0.094, -BODY_THICK * 0.5], 0.14)
  addStrapPin([ 0.000, -0.248, -BODY_THICK * 0.5], Math.PI)

  // --------------------------------------------------------------------------
  // F. BACK DETAILS: SCULPTED 5-BOLT KIESEL HEEL + CONTROL CAVITY + 9V BATTERY BOX!
  // --------------------------------------------------------------------------
  const backZ = -BODY_THICK - 0.0002

  // 5 Recessed Black Neck-Joint Ferrules (signature Kiesel Zeus bolt-on!)
  for (const [bx, by] of [[-0.019, 0.044], [0.019, 0.044], [0.000, 0.028], [-0.019, 0.010], [0.019, 0.010]]) {
    const fer = new T.Mesh(new T.CylinderGeometry(0.0052, 0.0052, 0.0018, 16), blackMetal)
    fer.rotation.x = Math.PI / 2
    fer.position.set(bx, by, backZ - 0.0006)
    group.add(fer)
    const sc = new T.Mesh(tinyScrewGeo, chromeMat)
    sc.scale.set(1.5, 1.5, 1.4)
    sc.position.set(bx, by, backZ - 0.0015)
    group.add(sc)
  }

  // Matte-Black Rear Control Cavity Cover
  const ctrlShape = new T.Shape([
    new T.Vector2(-0.026, -0.056),
    new T.Vector2( 0.036, -0.046),
    new T.Vector2( 0.042,  0.022),
    new T.Vector2( 0.004,  0.058),
    new T.Vector2(-0.032,  0.026)
  ])
  const ctrlPlate = new T.Mesh(
    new T.ExtrudeGeometry(ctrlShape, { depth: 0.0020, bevelEnabled: true, bevelSize: 0.0005, bevelThickness: 0.0005 }),
    blackPlastic
  )
  ctrlPlate.position.set(0.072, -0.132, backZ - 0.0018)
  group.add(ctrlPlate)

  // Flip-Open 9V Battery Compartment (for Active Fishman Fluence Modern 7 Pickups!)
  const batBox = new T.Mesh(new RoundedBoxGeometry(0.034, 0.058, 0.0040, 2, 0.002), blackPlastic)
  batBox.position.set(-0.058, -0.158, backZ - 0.0016)
  group.add(batBox)

  // --------------------------------------------------------------------------
  // G. 7 GRADUATED MULTISCALE STRINGS (LOW B TO HIGH E!)
  // --------------------------------------------------------------------------
  for (let i = 0; i < 7; i++) {
    const { xNut, xBridge, yNut, yBridge, zNut, zBridge, radius: r } = setup.strings[i]
    const pSaddle = new T.Vector3(xBridge, yBridge, zBridge)
    const pNut = new T.Vector3(xNut, yNut, zNut)
    const pHead = lockPositions[i]
    // Tail anchored into rear Hipshot block
    const pTail = new T.Vector3(pSaddle.x + 0.042 * Math.sin(bridgeFanAngle), pSaddle.y - 0.042 * Math.cos(bridgeFanAngle), 0.0084)

    const sMat = i < 4 ? woundStringMat : plainStringMat

    for (const [a, b] of [[pTail, pSaddle], [pSaddle, pNut], [pNut, pHead]]) {
      const dir = new T.Vector3().subVectors(b, a)
      const len = dir.length()
      const sMesh = new T.Mesh(new T.CylinderGeometry(r, r, len, 8, 1), sMat)
      sMesh.position.copy(a).addScaledVector(dir, 0.5)
      sMesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize())
      group.add(sMesh)
    }
  }

  return group
}
