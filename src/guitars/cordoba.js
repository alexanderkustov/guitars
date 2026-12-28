import { partGroup } from '../lib/luthierParts.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { createScaleMetrics, buildNeckShaft, buildFretboard, addStringSegments } from '../lib/neckBuilder.js'
import { addStrapPin, addCavityPlate, addBatteryBox, createScrewGeometry } from '../lib/hardware.js'
import {
  heightCanvasToNormalTexture,
  getLacquerMicroMaps,
  getWoodPBR,
  applyFlamedChatoyanceShader,
  createBlackPlasticMaterial,
  createMetalMaterial,
  createPlasticMaterial,
  createContactShadow,
  mulberry32
} from '../lib/materials.js'

// ============================================================================
// ULTRA-DETAILED CÓRDOBA STAGE (GARNET / WINE EDGE BURST) THINLINE NYLON
// Built to authentic Córdoba Stage specs (650mm scale, 48mm nut, 22 frets,
// 406mmR Pau Ferro board, 40mm slim chambered mahogany body):
// - Bookmatched Flamed Maple veneer top in deep Garnet/Wine Edge Burst with
//   real-time anisotropic chatoyance shader & gloss clearcoat
// - True 3D recessed triple cathedral-arch soundholes on upper bass bout
//   exposing dark acoustic interior chamber + spruce bracing
// - 3 sculpted Pau Ferro/Walnut rotary knobs (Volume, EQ, Body Blend)
// - Pau Ferro classical tie-block bridge with mosaic tie-bar & bone saddle
// - True slotted classical headstock (through-cut slots + ivory rollers +
//   gold open-gear side plates + black buttons + pearloid Córdoba Arches inlay)
// - Set-in mahogany neck heel, chambered mahogany back w/ belly contour,
//   recessed 9V Fishman Stage battery box & electronics cavity cover
// ============================================================================

const TOP_THICK = 0.0045
const BACK_THICK = 0.0355
const BODY_THICK = TOP_THICK + BACK_THICK // 40mm (1.5") slim chambered thinline!
const NUT_W = 0.048            // 48mm Córdoba Fusion nut width
const FB_END_W = 0.060
const FB_BASE_Z = 0.0054
const {
  bridgeY: BRIDGE_Y,
  nutY: NUT_Y,
  fbEndY: FB_END_Y,
  fretY,
  neckWidthAtY,
  fbSurfaceZ
} = createScaleMetrics({
  scale: 0.650,
  bridgeY: -0.156,
  nutW: NUT_W,
  fbEndW: FB_END_W,
  frets: 22,
  fbEndMargin: 0.008,
  radius: 0.406,
  fbBaseZ: FB_BASE_Z,
  fbCrown: 0.0019
})

// ============================================================================
// 1. PROCEDURAL PBR TEXTURES (GARNET WINE FLAMED MAPLE, MAHOGANY, PAU FERRO, ARCHES)
// ============================================================================

// Bookmatched Flamed Maple Top in Deep Garnet / Wine Edge Burst
function createGarnetFlamedTopTextures() {
  const w = 1024, h = 1024
  const dCanvas = document.createElement('canvas')
  dCanvas.width = w; dCanvas.height = h
  const ctx = dCanvas.getContext('2d')

  const hCanvas = document.createElement('canvas')
  hCanvas.width = w; hCanvas.height = h
  const hCtx = hCanvas.getContext('2d')

  const rand = mulberry32(65022)

  // Deep radial Wine / Garnet Edge Burst: luminous burgundy-garnet center -> rich dark espresso edge
  const rad = ctx.createRadialGradient(w * 0.50, h * 0.56, w * 0.05, w * 0.50, h * 0.54, w * 0.54)
  rad.addColorStop(0.00, '#a62632')
  rad.addColorStop(0.32, '#861b26')
  rad.addColorStop(0.62, '#500d17')
  rad.addColorStop(0.84, '#21060b')
  rad.addColorStop(1.00, '#0c0305')
  ctx.fillStyle = rad
  ctx.fillRect(0, 0, w, h)

  hCtx.fillStyle = '#808080'
  hCtx.fillRect(0, 0, w, h)

  // Tight bookmatched flamed maple tiger ripples
  for (let y = 0; y < h; y += 2) {
    const waveL = Math.sin(y * 0.11) * 0.52 + Math.sin(y * 0.24 + 1.1) * 0.30 + Math.cos(y * 0.05) * 0.18
    const waveR = Math.sin(y * 0.108 + 0.5) * 0.52 + Math.sin(y * 0.235 + 2.2) * 0.30 + Math.cos(y * 0.052 + 1.2) * 0.18
    for (let side = 0; side < 2; side++) {
      const val = side === 0 ? waveL : waveR
      const x0 = side === 0 ? 0 : w / 2
      const bw = w / 2
      const bend = Math.sin(y * 0.02 + side * 1.4) * 8
      ctx.strokeStyle = val > 0
        ? `rgba(255, 182, 162, ${val * 0.14})`
        : `rgba(12, 2, 4, ${-val * 0.28})`
      ctx.lineWidth = 2.4
      ctx.beginPath()
      ctx.moveTo(x0, y)
      ctx.quadraticCurveTo(x0 + bw * 0.5, y + bend, x0 + bw, y + (side === 0 ? -3 : 3))
      ctx.stroke()

      const hv = Math.round(128 + val * 26)
      hCtx.strokeStyle = `rgb(${hv},${hv},${hv})`
      hCtx.lineWidth = 2.2
      hCtx.stroke()
    }
  }

  // Fine longitudinal maple grain lines
  for (let i = 0; i < 600; i++) {
    const x = rand() * w
    ctx.strokeStyle = rand() > 0.4 ? `rgba(14, 2, 4, ${0.04 + rand() * 0.08})` : `rgba(255, 200, 180, ${0.02 + rand() * 0.04})`
    ctx.lineWidth = 0.7 + rand() * 1.3
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + (rand() - 0.5) * 12, h * 0.33, x + (rand() - 0.5) * 12, h * 0.66, x, h)
    ctx.stroke()
  }

  // Subtle bookmatch center seam
  ctx.fillStyle = 'rgba(15, 2, 4, 0.18)'
  ctx.fillRect(w / 2 - 0.8, 0, 1.6, h)

  const map = new T.CanvasTexture(dCanvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8

  const normalMap = heightCanvasToNormalTexture(hCanvas, 1.15, false)
  return { map, normalMap }
}

// Rich Deep Reddish-Brown Chambered Mahogany Back & Neck
function createMahoganyTextures() {
  const w = 1024, h = 1024
  const dCanvas = document.createElement('canvas')
  dCanvas.width = w; dCanvas.height = h
  const ctx = dCanvas.getContext('2d')

  const hCanvas = document.createElement('canvas')
  hCanvas.width = w; hCanvas.height = h
  const hCtx = hCanvas.getContext('2d')

  const rCanvas = document.createElement('canvas')
  rCanvas.width = w; rCanvas.height = h
  const rCtx = rCanvas.getContext('2d')

  const rand = mulberry32(44812)

  ctx.fillStyle = '#471e16'
  ctx.fillRect(0, 0, w, h)
  hCtx.fillStyle = '#888888'
  hCtx.fillRect(0, 0, w, h)
  rCtx.fillStyle = '#525252'
  rCtx.fillRect(0, 0, w, h)

  // Warm reddish-mahogany ribbon grain
  for (let i = 0; i < 420; i++) {
    const x = rand() * w
    const width = 1.5 + rand() * 12
    const pick = rand()
    ctx.strokeStyle = pick < 0.5
      ? `rgba(38, 13, 9, ${0.14 + rand() * 0.22})`
      : pick < 0.82
        ? `rgba(104, 46, 30, ${0.10 + rand() * 0.18})`
        : `rgba(148, 74, 46, ${0.07 + rand() * 0.12})`
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + (rand() - 0.5) * 18, h * 0.33, x + (rand() - 0.5) * 18, h * 0.66, x, h)
    ctx.stroke()
  }

  // Open mahogany pores
  for (let i = 0; i < 12000; i++) {
    const px = rand() * w, py = rand() * h, len = 4 + rand() * 24, pw = 0.6 + rand() * 1.1
    const a = 0.18 + rand() * 0.34
    ctx.fillStyle = `rgba(22, 7, 5, ${a})`
    ctx.fillRect(px, py, pw, len)
    hCtx.fillStyle = `rgba(34, 34, 34, ${a})`
    hCtx.fillRect(px, py, pw, len)
    rCtx.fillStyle = `rgba(170, 170, 170, ${a})`
    rCtx.fillRect(px, py, pw, len)
  }

  const map = new T.CanvasTexture(dCanvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8

  const normalMap = heightCanvasToNormalTexture(hCanvas, 2.0, true)
  const roughnessMap = new T.CanvasTexture(rCanvas)
  roughnessMap.wrapS = roughnessMap.wrapT = T.RepeatWrapping
  roughnessMap.anisotropy = 8

  return { map, normalMap, roughnessMap }
}

// Córdoba Mother-of-Pearl Cathedral Arches Headstock Inlay Texture
function createCordobaArchesTexture() {
  const w = 512, h = 256
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, w, h)

  // Warm mother-of-pearl sheen gradient
  const pearl = ctx.createLinearGradient(0, 0, w, h)
  pearl.addColorStop(0.0, '#f4efe2')
  pearl.addColorStop(0.45, '#e2ebe8')
  pearl.addColorStop(0.75, '#f6eedc')
  pearl.addColorStop(1.0, '#dce5ec')

  ctx.strokeStyle = pearl
  ctx.fillStyle = pearl
  ctx.lineWidth = 10
  ctx.lineCap = 'round'

  // Iconic Córdoba 3-arch Moorish / Cathedral crest emblem!
  const cx = w * 0.5, baseY = h * 0.72
  for (const [dx, rx, ry] of [[-78, 34, 48], [0, 44, 68], [78, 34, 48]]) {
    ctx.beginPath()
    ctx.moveTo(cx + dx - rx, baseY)
    ctx.lineTo(cx + dx - rx, baseY - ry * 0.55)
    ctx.quadraticCurveTo(cx + dx, baseY - ry * 1.45, cx + dx + rx, baseY - ry * 0.55)
    ctx.lineTo(cx + dx + rx, baseY)
    ctx.stroke()
  }
  // Subtle baseline bar
  ctx.lineWidth = 7
  ctx.beginPath()
  ctx.moveTo(cx - 126, baseY + 12)
  ctx.lineTo(cx + 126, baseY + 12)
  ctx.stroke()

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// Classical Tie-Block Decorative Mosaic Inlay Strip
function createBridgeMosaicTexture() {
  const w = 512, h = 64
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#2d1911'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#e5cfa2'
  ctx.fillRect(0, 6, w, 6)
  ctx.fillRect(0, h - 12, w, 6)
  for (let x = 0; x < w; x += 24) {
    ctx.fillStyle = (x / 24) % 2 === 0 ? '#a85538' : '#e5cfa2'
    ctx.fillRect(x + 2, 16, 20, h - 32)
  }
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

// ============================================================================
// 2. CÓRDOBA STAGE SINGLE-CUTAWAY SILHOUETTE + 3 TRUE CATHEDRAL SOUNDHOLE PORTS!
// ============================================================================

// Graceful Córdoba Stage thinline classical-crossover silhouette (mm relative to y=0)
const STAGE_OUTLINE_MM = [
  [-28, 144],
  [ 28, 134],
  // Smooth Florentine/Venetian single cutaway exposing 22nd fret
  [ 40,  94],
  [ 54,  76],
  [ 74,  76],
  [ 96,  92],
  [114, 114],
  [124, 110], // Smooth rounded treble cutaway tip
  [129,  82],
  [122,  32],
  [109, -16], // Waist (treble)
  [116, -58],
  [150, -118],
  [172, -172],
  [170, -220],
  [142, -264],
  [ 86, -292],
  [  0, -301], // Full classical lower bout bottom
  [-88, -292],
  [-144, -264],
  [-172, -218],
  [-174, -168],
  [-146, -104],
  [-112, -24], // Waist (bass)
  [-124,  34],
  [-136,  84],
  [-126, 128],
  [ -94, 154], // Full rounded classical upper bass bout (no sharp horn!)
  [ -56, 152]
]

// Helper: rounded trapezoid/cathedral-arch soundhole path for true 3D top cutouts!
function createSoundPortPath(cx, cy, wTop, wBot, h, angle) {
  const path = new T.Path()
  const raw = [
    [-wBot * 0.5, -h * 0.5],
    [ wBot * 0.5, -h * 0.5],
    [ wTop * 0.5,  h * 0.5],
    [-wTop * 0.5,  h * 0.5]
  ]
  const cos = Math.cos(angle), sin = Math.sin(angle)
  const rot = ([x, y]) => [cx + x * cos - y * sin, cy + x * sin + y * cos]
  const pts = raw.map(rot)
  const curve = new T.CatmullRomCurve3(pts.map(([x, y]) => new T.Vector3(x, y, 0)), true, 'centripetal', 0.35)
  const dense = curve.getPoints(32)
  path.moveTo(dense[0].x, dense[0].y)
  for (let i = 1; i < dense.length; i++) path.lineTo(dense[i].x, dense[i].y)
  path.closePath()
  return path
}

function buildStageBodyShape(withSoundholes = false) {
  const pts = STAGE_OUTLINE_MM.map(([x, y]) => new T.Vector3(x * 0.001, y * 0.001, 0))
  const curve = new T.CatmullRomCurve3(pts, true, 'centripetal', 0.5)
  const shape = new T.Shape(curve.getPoints(pts.length * 6).map(p => new T.Vector2(p.x, p.y)))

  if (withSoundholes) {
    // Iconic Córdoba Stage trio of arched/trapezoidal sound ports fanned along upper bass bout!
    shape.holes.push(createSoundPortPath(-0.088,  0.106, 0.017, 0.025, 0.014,  0.58))
    shape.holes.push(createSoundPortPath(-0.098,  0.074, 0.020, 0.030, 0.017,  0.12))
    shape.holes.push(createSoundPortPath(-0.091,  0.040, 0.018, 0.026, 0.015, -0.34))
  }
  return shape
}

// ============================================================================
// 3. BUILD THE COMPLETE CÓRDOBA STAGE (GARNET / WINE BURST) MASTERPIECE
// ============================================================================

export function buildCordobaStage() {
  const group = new T.Group()
  group.rotation.set(0.04, -0.18, 0)
  group.position.y = -0.055

  const topTex = createGarnetFlamedTopTextures()
  const mahogTex = createMahoganyTextures()
  const archesTex = createCordobaArchesTexture()
  const mosaicTex = createBridgeMosaicTexture()
  const pauFerroPBR = getWoodPBR('rosewood')
  const walnutPBR = getWoodPBR('walnut')
  const lacquerMicro = getLacquerMicroMaps()

  const goldMat = createMetalMaterial('gold')
  const chromeMat = createMetalMaterial('chrome')
  const blackPlastic = createBlackPlasticMaterial()
  const boneMat = createPlasticMaterial(0xf5ebd2, false)
  const darkChamberMat = new T.MeshStandardMaterial({ color: 0x090504, roughness: 0.92 })
  const spruceInteriorMat = new T.MeshStandardMaterial({ color: 0x7b5634, roughness: 0.85 })

  // Gloss Bookmatched Flamed Maple Top in Deep Garnet Wine Edge Burst + Real Chatoyance!
  const garnetTopMat = applyFlamedChatoyanceShader(
    new T.MeshPhysicalMaterial({
      map: topTex.map,
      normalMap: topTex.normalMap,
      normalScale: new T.Vector2(0.32, 0.32),
      roughness: 0.14,
      roughnessMap: lacquerMicro.roughnessMap,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.038,
      clearcoatNormalMap: lacquerMicro.normalMap,
      clearcoatNormalScale: new T.Vector2(0.14, 0.14),
      ior: 1.52,
      reflectivity: 0.90
    }),
    0.24
  )

  // Warm wood binding edge along top rim
  const bindingMat = new T.MeshPhysicalMaterial({
    color: 0xcfa46e,
    roughness: 0.24,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08
  })

  // Satin-gloss Chambered Mahogany Back, Sides & Set-In Neck
  const mahoganyMat = new T.MeshPhysicalMaterial({
    map: mahogTex.map,
    normalMap: mahogTex.normalMap,
    normalScale: new T.Vector2(0.68, 0.68),
    roughnessMap: mahogTex.roughnessMap,
    roughness: 0.54,
    metalness: 0.0,
    clearcoat: 0.55,
    clearcoatRoughness: 0.18
  })

  // Streaky Pau Ferro Fretboard, Bridge & Headstock Veneer
  const pauFerroMat = new T.MeshPhysicalMaterial({
    map: pauFerroPBR.map,
    normalMap: pauFerroPBR.normalMap,
    normalScale: new T.Vector2(0.55, 0.55),
    roughnessMap: pauFerroPBR.roughnessMap,
    color: 0x9c6d56,
    roughness: 0.58,
    clearcoat: 0.16,
    clearcoatRoughness: 0.38
  })

  // Turned Walnut / Pau Ferro Control Knobs
  const woodKnobMat = new T.MeshPhysicalMaterial({
    map: walnutPBR.map,
    normalMap: walnutPBR.normalMap,
    normalScale: new T.Vector2(0.45, 0.45),
    color: 0x8a543c,
    roughness: 0.36,
    clearcoat: 0.52,
    clearcoatRoughness: 0.20
  })

  const silverWoundMat = new T.MeshStandardMaterial({ color: 0xdfe4eb, metalness: 0.94, roughness: 0.26 })
  const clearNylonMat = new T.MeshPhysicalMaterial({
    color: 0xf4f0e4,
    roughness: 0.14,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08
  })

  const tinyScrewGeo = createScrewGeometry(0.0014)

  // --------------------------------------------------------------------------
  // A. TWO-LAYER THINLINE CHAMBERED BODY (FLAMED MAPLE TOP W/ 3 TRUE SOUNDHOLES + MAHOGANY BACK)
  // --------------------------------------------------------------------------
  const topShape = buildStageBodyShape(true)
  const backShape = buildStageBodyShape(false)

  const topBevel = 0.0016
  const topGeo = new T.ExtrudeGeometry(topShape, {
    depth: TOP_THICK - topBevel,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: topBevel,
    bevelThickness: topBevel,
    curveSegments: 1
  })
  topGeo.translate(0, 0, -TOP_THICK)
  topGeo.computeBoundingBox()
  {
    const { min, max } = topGeo.boundingBox
    const sx = max.x - min.x, sy = max.y - min.y
    const pos = topGeo.attributes.position, uv = topGeo.attributes.uv
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - min.x) / sx, (pos.getY(i) - min.y) / sy)
    }
  }
  const topMesh = new T.Mesh(topGeo, [garnetTopMat, bindingMat])
  topMesh.castShadow = true
  topMesh.receiveShadow = true
  group.add(topMesh)

  // Cover all three ports while keeping the lining inside the curved upper bout.
  const chamberBack = new T.Mesh(new T.PlaneGeometry(0.054, 0.098), darkChamberMat)
  chamberBack.position.set(-0.091, 0.074, -TOP_THICK + 0.0002)
  group.add(chamberBack)
  // Subtle warm spruce internal acoustic brace glimpsed inside the dark chamber
  const brace = new T.Mesh(new T.BoxGeometry(0.068, 0.005, 0.002), spruceInteriorMat)
  brace.position.set(-0.094, 0.073, -TOP_THICK + 0.0005)
  brace.rotation.z = 0.12
  group.add(brace)

  // Chambered Mahogany Back & Sides (sits cleanly behind TOP_THICK so dark soundholes stay deeply recessed!)
  const backBevel = 0.0042
  const backGeo = new T.ExtrudeGeometry(backShape, {
    depth: BACK_THICK - backBevel * 2,
    bevelEnabled: true,
    bevelSegments: 5,
    bevelSize: backBevel * 0.72,
    bevelThickness: backBevel,
    curveSegments: 1
  })
  backGeo.translate(0, 0, -BODY_THICK + backBevel - 0.0004)
  backGeo.computeBoundingBox()
  {
    const { min, max } = backGeo.boundingBox
    const sx = max.x - min.x, sy = max.y - min.y
    const pos = backGeo.attributes.position, uv = backGeo.attributes.uv
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - min.x) / sx, (pos.getY(i) - min.y) / sy)
    }
  }
  const backMesh = new T.Mesh(backGeo, mahoganyMat)
  backMesh.castShadow = true
  backMesh.receiveShadow = true
  group.add(backMesh)

  // --------------------------------------------------------------------------
  // B. SET-IN MAHOGANY FUSION NECK + CARVED CLASSICAL HEEL
  // --------------------------------------------------------------------------
  group.add(buildNeckShaft({
    yStart: 0.110,
    yEnd: NUT_Y + 0.006,
    widthAtY: neckWidthAtY,
    depthFn: ty => T.MathUtils.lerp(0.0175, 0.0155, ty) + Math.pow(1 - T.MathUtils.clamp(ty * 4.6, 0, 1), 2) * 0.022,
    material: mahoganyMat
  }))

  // --------------------------------------------------------------------------
  // C. 16"-RADIUS PAU FERRO FRETBOARD (22 FRETS, 48MM BONE NUT, SIDE DOTS)
  // --------------------------------------------------------------------------
  const fbGroup = buildFretboard({
    yStart: FB_END_Y,
    yEnd: NUT_Y,
    widthAtY: neckWidthAtY,
    surfaceZ: fbSurfaceZ,
    baseZ: FB_BASE_Z,
    endCapW: FB_END_W,
    material: pauFerroMat,
    frets: 22,
    fretY,
    fretMat: chromeMat,
    fretRadius: 0.00082,
    fretLift: 0.00055,
    fretInset: 0.0006,
    sideDotFrets: [5, 7, 9, 12, 15, 17],
    sideDotMat: boneMat,
    sideDotZ: FB_BASE_Z * 0.58
  })
  group.add(fbGroup)

  // 48mm Compensated Bone Nut
  const nutMesh = new T.Mesh(new RoundedBoxGeometry(NUT_W + 0.0006, 0.0052, 0.0068, 2, 0.0008), boneMat)
  nutMesh.position.set(0, NUT_Y + 0.0024, FB_BASE_Z + 0.0024)
  fbGroup.add(nutMesh)

  // --------------------------------------------------------------------------
  // D. TRUE SLOTTED CLASSICAL HEADSTOCK + PEARLOID CÓRDOBA ARCHES + GOLD/BLACK TUNERS
  // --------------------------------------------------------------------------
  const HEAD_ANGLE = T.MathUtils.degToRad(14)
  const headGroup = new T.Group()
  headGroup.position.set(0, NUT_Y + 0.004, FB_BASE_Z + 0.0005)
  headGroup.rotation.x = -HEAD_ANGLE
  group.add(headGroup)

  // Classic Córdoba crested slotted headstock silhouette
  const headShape = new T.Shape()
  headShape.moveTo(-0.024, 0.000)
  headShape.lineTo(-0.036, 0.022)
  headShape.lineTo(-0.038, 0.148)
  headShape.quadraticCurveTo(-0.024, 0.168, -0.012, 0.162)
  headShape.quadraticCurveTo( 0.000, 0.178,  0.012, 0.162) // Iconic classical center crown!
  headShape.quadraticCurveTo( 0.024, 0.168,  0.038, 0.148)
  headShape.lineTo( 0.036, 0.022)
  headShape.lineTo( 0.024, 0.000)
  headShape.closePath()

  // Two TRUE through-cut rectangular classical tuner slots!
  for (const sx of [-0.0175, 0.0175]) {
    const slot = new T.Path()
    const sw = 0.0068, y0 = 0.026, y1 = 0.122
    slot.moveTo(sx - sw, y0)
    slot.lineTo(sx + sw, y0)
    slot.lineTo(sx + sw, y1)
    slot.lineTo(sx - sw, y1)
    slot.closePath()
    headShape.holes.push(slot)
  }

  const HEAD_THICK = 0.0185
  // Silky Pau Ferro headstock overlay (normalized UVs + subtle wood sheen -> zero specular speckle!)
  const headVeneerMat = new T.MeshPhysicalMaterial({
    map: pauFerroPBR.map,
    normalMap: pauFerroPBR.normalMap,
    normalScale: new T.Vector2(0.14, 0.14),
    color: 0x7c503c,
    roughness: 0.34,
    metalness: 0.0,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18
  })
  const normalizeHeadUVs = geo => {
    geo.computeBoundingBox()
    const { min, max } = geo.boundingBox
    const sx = max.x - min.x, sy = max.y - min.y
    const pos = geo.attributes.position, uv = geo.attributes.uv
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - min.x) / sx, (pos.getY(i) - min.y) / sy)
    }
    uv.needsUpdate = true
  }

  // Front Pau Ferro veneer cap + Mahogany back (cleanly separated in Z so zero Z-fighting!)
  const headFrontGeo = new T.ExtrudeGeometry(headShape, {
    depth: 0.0022, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.0005, bevelThickness: 0.0005
  })
  headFrontGeo.translate(0, 0, -0.0027)
  normalizeHeadUVs(headFrontGeo)
  headGroup.add(new T.Mesh(headFrontGeo, [headVeneerMat, bindingMat]))

  const headBackGeo = new T.ExtrudeGeometry(headShape, {
    depth: HEAD_THICK - 0.0044, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.0006, bevelThickness: 0.0006
  })
  headBackGeo.translate(0, 0, -HEAD_THICK + 0.0008)
  normalizeHeadUVs(headBackGeo)
  headGroup.add(new T.Mesh(headBackGeo, mahoganyMat))

  // Pearloid Córdoba Cathedral Arches Crest Inlay at top of headstock!
  const archesPlane = new T.Mesh(
    new T.PlaneGeometry(0.046, 0.023),
    new T.MeshPhysicalMaterial({ map: archesTex, transparent: true, alphaTest: 0.05, roughness: 0.18, clearcoat: 0.75, depthWrite: false })
  )
  archesPlane.position.set(0, 0.144, 0.0006)
  headGroup.add(archesPlane)

  // Gold Classical Side Plates, Ivory String Rollers & Black Tuning Buttons (3 per side!)
  const rollerPositions = []
  const mHead = new T.Matrix4().compose(headGroup.position, headGroup.quaternion, headGroup.scale)
  const rollerYs = [0.044, 0.075, 0.106]

  for (const s of [-1, 1]) {
    // Engraved gold tuner side plate along outer flank of headstock
    const plate = new T.Mesh(new RoundedBoxGeometry(0.0024, 0.098, 0.0135, 2, 0.0006), goldMat)
    plate.position.set(s * 0.0385, 0.075, -HEAD_THICK * 0.52)
    headGroup.add(plate)

    for (let k = 0; k < 3; k++) {
      const ry = rollerYs[k]
      // Ivory classical roller spanning horizontally across the slot!
      const roller = new T.Mesh(new T.CylinderGeometry(0.0046, 0.0046, 0.016, 16), boneMat)
      roller.rotation.z = Math.PI / 2
      roller.position.set(s * 0.0175, ry, -HEAD_THICK * 0.50)
      headGroup.add(roller)

      // Gold gear cog & shaft protruding from rear/side
      const gear = new T.Mesh(new T.CylinderGeometry(0.0052, 0.0052, 0.0022, 16), goldMat)
      gear.rotation.z = Math.PI / 2
      gear.position.set(s * 0.040, ry, -HEAD_THICK * 0.52)
      headGroup.add(gear)

      const shaft = new T.Mesh(new T.CylinderGeometry(0.0020, 0.0020, 0.022, 12), goldMat)
      shaft.rotation.x = Math.PI / 2
      shaft.position.set(s * 0.038, ry, -HEAD_THICK - 0.011)
      headGroup.add(shaft)

      // Matte-black sculpted classical tuner button pointing backward
      const btn = new T.Mesh(new RoundedBoxGeometry(0.017, 0.013, 0.0065, 2, 0.0026), blackPlastic)
      btn.position.set(s * 0.038, ry, -HEAD_THICK - 0.024)
      headGroup.add(btn)
    }
  }
  // Map strings 0..2 (E,A,D) -> left rollers bottom-to-top; strings 3..5 (G,B,E) -> right rollers top-to-bottom
  for (let i = 0; i < 6; i++) {
    const s = i < 3 ? -1 : 1
    const ry = i < 3 ? rollerYs[i] : rollerYs[5 - i]
    rollerPositions.push(new T.Vector3(s * 0.0175, ry, -HEAD_THICK * 0.34).applyMatrix4(mHead))
  }

  // --------------------------------------------------------------------------
  // E. PAU FERRO CLASSICAL TIE-BLOCK BRIDGE + MOSAIC STRIP + COMPENSATED BONE SADDLE
  // --------------------------------------------------------------------------
  const bridgeGroup = new T.Group()
  bridgeGroup.userData.luthierPart = 'bridge'
  bridgeGroup.position.set(0, BRIDGE_Y, 0)
  group.add(bridgeGroup)

  const bridgeAO = createContactShadow(0.205, 0.046, 0.45)
  bridgeAO.position.set(0, -0.008, 0.0003)
  bridgeGroup.add(bridgeAO)

  // Sculpted winged Pau Ferro classical bridge base
  const bridgeWings = new T.Mesh(new RoundedBoxGeometry(0.184, 0.029, 0.0055, 2, 0.0014), pauFerroMat)
  bridgeWings.position.set(0, -0.008, 0.0026)
  bridgeWings.castShadow = true
  bridgeWings.receiveShadow = true
  bridgeGroup.add(bridgeWings)

  // Raised central tie-block & saddle ridge
  const tieBlock = new T.Mesh(new RoundedBoxGeometry(0.082, 0.028, 0.0096, 2, 0.0012), pauFerroMat)
  tieBlock.position.set(0, -0.008, 0.0048)
  tieBlock.castShadow = true
  bridgeGroup.add(tieBlock)

  // Decorative mosaic wooden inlay along rear tie-bar
  const mosaicBar = new T.Mesh(
    new T.PlaneGeometry(0.078, 0.0085),
    new T.MeshPhysicalMaterial({ map: mosaicTex, roughness: 0.3, clearcoat: 0.7 })
  )
  mosaicBar.position.set(0, -0.016, 0.0098)
  bridgeGroup.add(mosaicBar)

  // Compensated Bone Saddle
  const saddle = new T.Mesh(new RoundedBoxGeometry(0.078, 0.0032, 0.0068, 2, 0.0007), boneMat)
  saddle.position.set(0, 0.000, 0.0094)
  saddle.castShadow = true
  bridgeGroup.add(saddle)

  // --------------------------------------------------------------------------
  // F. 3 TURNED WALNUT/PAU FERRO CONTROL KNOBS (VOLUME · EQ · BODY BLEND)
  // --------------------------------------------------------------------------
  const knobPositions = [
    ['volume', 0.086, -0.106], // Volume
    ['eq', 0.106, -0.146], // EQ
    ['blend', 0.120, -0.188]  // Body Blend
  ]
  for (const [key, kx, ky] of knobPositions) {
    const kG = new T.Group()
    kG.userData.luthierPart = key
    kG.position.set(kx, ky, 0)
    group.add(kG)

    const kAO = createContactShadow(0.032, 0.032, 0.50)
    kAO.position.z = 0.0003
    kG.add(kAO)

    const kCyl = new T.Mesh(new T.CylinderGeometry(0.0092, 0.0100, 0.0145, 28), woodKnobMat)
    kCyl.rotation.x = Math.PI / 2; kCyl.position.z = 0.0078; kCyl.castShadow = true
    kG.add(kCyl)

    const kCap = new T.Mesh(new T.CylinderGeometry(0.0086, 0.0092, 0.0018, 28), woodKnobMat)
    kCap.rotation.x = Math.PI / 2; kCap.position.z = 0.0156
    kG.add(kCap)

    // Subtle brass position marker dot on knob top
    const dot = new T.Mesh(new T.CylinderGeometry(0.0014, 0.0014, 0.0008, 12), goldMat)
    dot.rotation.x = Math.PI / 2; dot.position.set(0, 0.0052, 0.0166)
    kG.add(dot)
  }

  // --------------------------------------------------------------------------
  // G. BACK HARDWARE (9V FISHMAN BATTERY BOX, ELECTRONICS COVER, ENDPIN JACK)
  // --------------------------------------------------------------------------
  const backZ = -BODY_THICK - 0.0002

  // Matte-black recessed 9V Fishman Stage battery compartment
  addBatteryBox(group, { pos: [-0.010, -0.236, backZ - 0.0008], w: 0.068, h: 0.034, depth: 0.0032, radius: 0.0022, material: blackPlastic })

  const cover = partGroup(group, 'cover')
  // Matte-black control cavity cover on mahogany back
  addCavityPlate(cover, {
    w: 0.072, h: 0.116, r: 0.018, pos: [0.092, -0.148, backZ - 0.0020], rotZ: 0.24, depth: 0.0022,
    material: blackPlastic, screwGeo: tinyScrewGeo, screwMat: goldMat, screwZ: backZ - 0.0028,
    screws: [[0.068, -0.098], [0.118, -0.106], [0.116, -0.194], [0.064, -0.186]]
  })

  // Gold Endpin Output Jack (bottom butt) & Gold Upper Strap Button
  const endJack = new T.Group()
  endJack.position.set(0, -0.302, -BODY_THICK * 0.5)
  endJack.rotation.z = Math.PI
  group.add(endJack)
  const jStem = new T.Mesh(new T.CylinderGeometry(0.0062, 0.0056, 0.011, 18), goldMat)
  jStem.position.y = 0.005; endJack.add(jStem)
  const jHole = new T.Mesh(new T.CylinderGeometry(0.0034, 0.0034, 0.004, 14), darkChamberMat)
  jHole.position.y = 0.0095; endJack.add(jHole)

  addStrapPin(group, {
    pos: [-0.034, 0.140, -BODY_THICK * 0.55], rotZ: 1.25, material: goldMat,
    stemRTop: 0.0038, stemRBot: 0.003, stemH: 0.0075, capRTop: 0.0064, capRBot: 0.0056, capH: 0.003
  })

  // --------------------------------------------------------------------------
  const wires = partGroup(group, 'strings')
  // H. 6 CLASSICAL NYLON STRINGS (3 SILVER-WOUND BASS + 3 CLEAR-IVORY TREBLE)
  // --------------------------------------------------------------------------
  const bridgeSpacing = 0.0114
  const nutSpacing = 0.0078
  for (let i = 0; i < 6; i++) {
    const xBridge = (i - 2.5) * bridgeSpacing
    const xNut = (i - 2.5) * nutSpacing
    const zNut = fbSurfaceZ(xNut) + 0.0028
    const zSaddle = 0.0128
    const r = i < 3 ? (0.00064 - i * 0.00007) : (0.00054 - (i - 3) * 0.00006)
    const sMat = i < 3 ? silverWoundMat : clearNylonMat

    const tieWrap = new T.Mesh(new T.TorusGeometry(0.0032, r * 1.15, 8, 12), sMat)
    tieWrap.rotation.y = Math.PI / 2
    tieWrap.position.set(xBridge, BRIDGE_Y - 0.017, 0.0096)
    wires.add(tieWrap)

    addStringSegments(wires, [
      new T.Vector3(xBridge, BRIDGE_Y - 0.016, 0.0102),
      new T.Vector3(xBridge, BRIDGE_Y, zSaddle),
      new T.Vector3(xNut, NUT_Y + 0.0024, zNut),
      rollerPositions[i]
    ], r, sMat)
  }

  return group
}
