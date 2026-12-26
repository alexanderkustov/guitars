import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  heightCanvasToNormalTexture,
  getLacquerMicroMaps,
  getPebbledPlasticMaps,
  getWoodPBR,
  applyFlamedChatoyanceShader,
  createMetalMaterial,
  createPlasticMaterial,
  createContactShadow,
  mulberry32
} from './materials.js'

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

const SCALE = 0.650
const BRIDGE_Y = -0.156
const NUT_Y = BRIDGE_Y + SCALE // +0.494
const TOP_THICK = 0.0045
const BACK_THICK = 0.0355
const BODY_THICK = TOP_THICK + BACK_THICK // 40mm (1.5") slim chambered thinline!
const NUT_W = 0.048            // 48mm Córdoba Fusion nut width
const FB_END_W = 0.060
const FB_RADIUS = 0.406        // 16" (406mm) Fusion fretboard radius
const FB_BASE_Z = 0.0054
const FB_CROWN = 0.0019

function fretY(n) {
  return NUT_Y - SCALE * (1 - Math.pow(2, -n / 12))
}
const FB_END_Y = fretY(22) - 0.008 // 22 frets! (~ +0.020)

function neckWidthAtY(y) {
  const t = T.MathUtils.clamp((NUT_Y - y) / (NUT_Y - FB_END_Y), 0, 1)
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
  const pebbled = getPebbledPlasticMaps()

  const goldMat = createMetalMaterial('gold')
  const chromeMat = createMetalMaterial('chrome')
  const blackPlastic = createPlasticMaterial(0x141519, true)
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

  const tinyScrewGeo = new T.CylinderGeometry(0.0014, 0.0014, 0.0009, 10)
  tinyScrewGeo.rotateX(Math.PI / 2)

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

  // Dark recessed acoustic chamber lining cleanly tucked at z = -0.0046 behind the 4.5mm maple top cap!
  const chamberBack = new T.Mesh(new T.PlaneGeometry(0.088, 0.120), darkChamberMat)
  chamberBack.position.set(-0.092, 0.074, -TOP_THICK + 0.0002)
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
  {
    const segY = 30, segU = 18
    const positions = [], uvs = [], indices = []
    for (let j = 0; j <= segY; j++) {
      const ty = j / segY
      const y = T.MathUtils.lerp(0.110, NUT_Y + 0.006, ty)
      const halfW = neckWidthAtY(y) * 0.5
      // Smooth sculpted set-in classical heel transition into body!
      const heelBlend = Math.pow(1 - T.MathUtils.clamp(ty * 4.6, 0, 1), 2)
      const neckDepth = T.MathUtils.lerp(0.0175, 0.0155, ty) + heelBlend * 0.022
      for (let i = 0; i <= segU; i++) {
        const u = i / segU, theta = Math.PI * u
        positions.push(-Math.cos(theta) * halfW, y, -Math.pow(Math.sin(theta), 0.78) * neckDepth)
        uvs.push(u, ty * 2.0)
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
    const neckMesh = new T.Mesh(neckGeo, mahoganyMat)
    neckMesh.castShadow = true
    group.add(neckMesh)
  }

  // --------------------------------------------------------------------------
  // C. 16"-RADIUS PAU FERRO FRETBOARD (22 FRETS, 48MM BONE NUT, SIDE DOTS)
  // --------------------------------------------------------------------------
  const fbGroup = new T.Group()
  group.add(fbGroup)

  const fbSegX = 16, fbSegY = 24
  const fbPos = [], fbUV = [], fbIdx = []
  for (let j = 0; j <= fbSegY; j++) {
    const ty = j / fbSegY
    const y = T.MathUtils.lerp(FB_END_Y, NUT_Y, ty)
    const halfW = neckWidthAtY(y) * 0.5
    for (let i = 0; i <= fbSegX; i++) {
      const u = i / fbSegX
      const x = T.MathUtils.lerp(-halfW, halfW, u)
      fbPos.push(x, y, fbSurfaceZ(x))
      fbUV.push(u, ty * 2.2)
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
  const fbMesh = new T.Mesh(fbGeo, pauFerroMat)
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
    fbGroup.add(new T.Mesh(sGeo, pauFerroMat))
  }
  const fbCap = new T.Mesh(new T.BoxGeometry(FB_END_W, 0.0022, FB_BASE_Z + 0.0014), pauFerroMat)
  fbCap.position.set(0, FB_END_Y, (FB_BASE_Z + 0.0014) * 0.5)
  fbGroup.add(fbCap)

  // 22 Curved Nickel-Silver Frets
  for (let n = 1; n <= 22; n++) {
    const fy = fretY(n)
    const halfW = neckWidthAtY(fy) * 0.5 - 0.0006
    const pts = []
    for (let k = 0; k <= 10; k++) {
      const x = T.MathUtils.lerp(-halfW, halfW, k / 10)
      pts.push(new T.Vector3(x, fy, fbSurfaceZ(x) + 0.00055))
    }
    fbGroup.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 12, 0.00082, 8, false), chromeMat))
  }

  // Subtle Pearloid Side Dots along bass edge (frets 5, 7, 9, 12, 15, 17)
  const sdGeo = new T.CylinderGeometry(0.0010, 0.0010, 0.0006, 12)
  sdGeo.rotateZ(Math.PI / 2)
  for (const f of [5, 7, 9, 12, 15, 17]) {
    const yMid = (fretY(f - 1) + fretY(f)) * 0.5
    const xEdge = -neckWidthAtY(yMid) * 0.5 - 0.0002
    for (const dy of f === 12 ? [-0.0028, 0.0028] : [0]) {
      const sd = new T.Mesh(sdGeo, boneMat)
      sd.position.set(xEdge, yMid + dy, FB_BASE_Z * 0.58)
      fbGroup.add(sd)
    }
  }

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
    [0.086, -0.106], // Volume
    [0.106, -0.146], // EQ
    [0.120, -0.188]  // Body Blend
  ]
  for (const [kx, ky] of knobPositions) {
    const kG = new T.Group()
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
  const batt = new T.Mesh(new RoundedBoxGeometry(0.068, 0.034, 0.0032, 2, 0.0022), blackPlastic)
  batt.position.set(-0.010, -0.236, backZ - 0.0008)
  group.add(batt)

  // Matte-black control cavity cover on mahogany back
  const ctrlPlate = new T.Mesh(
    new T.ExtrudeGeometry(roundedRectShape(0.072, 0.116, 0.018), { depth: 0.0022, bevelEnabled: true, bevelSize: 0.0005, bevelThickness: 0.0005 }),
    blackPlastic
  )
  ctrlPlate.position.set(0.092, -0.148, backZ - 0.0020)
  ctrlPlate.rotation.z = 0.24
  group.add(ctrlPlate)

  for (const [cx, cy] of [[0.068, -0.098], [0.118, -0.106], [0.116, -0.194], [0.064, -0.186]]) {
    const sc = new T.Mesh(tinyScrewGeo, goldMat)
    sc.position.set(cx, cy, backZ - 0.0028)
    group.add(sc)
  }

  // Gold Endpin Output Jack (bottom butt) & Gold Upper Strap Button
  const endJack = new T.Group()
  endJack.position.set(0, -0.302, -BODY_THICK * 0.5)
  endJack.rotation.z = Math.PI
  group.add(endJack)
  const jStem = new T.Mesh(new T.CylinderGeometry(0.0062, 0.0056, 0.011, 18), goldMat)
  jStem.position.y = 0.005; endJack.add(jStem)
  const jHole = new T.Mesh(new T.CylinderGeometry(0.0034, 0.0034, 0.004, 14), darkChamberMat)
  jHole.position.y = 0.0095; endJack.add(jHole)

  const upperPin = new T.Group()
  upperPin.position.set(-0.034, 0.140, -BODY_THICK * 0.55)
  upperPin.rotation.z = 1.25
  group.add(upperPin)
  const uStem = new T.Mesh(new T.CylinderGeometry(0.0038, 0.003, 0.0075, 14), goldMat)
  uStem.position.y = 0.004; upperPin.add(uStem)
  const uCap = new T.Mesh(new T.CylinderGeometry(0.0064, 0.0056, 0.003, 16), goldMat)
  uCap.position.y = 0.0085; upperPin.add(uCap)

  // --------------------------------------------------------------------------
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

    // Tie-wrap loop behind the bone saddle
    const tieWrap = new T.Mesh(new T.TorusGeometry(0.0032, r * 1.15, 8, 12), sMat)
    tieWrap.rotation.y = Math.PI / 2
    tieWrap.position.set(xBridge, BRIDGE_Y - 0.017, 0.0096)
    group.add(tieWrap)

    const pTie = new T.Vector3(xBridge, BRIDGE_Y - 0.016, 0.0102)
    const pSaddle = new T.Vector3(xBridge, BRIDGE_Y, zSaddle)
    const pNut = new T.Vector3(xNut, NUT_Y + 0.0024, zNut)
    const pRoller = rollerPositions[i]

    for (const [a, b] of [[pTie, pSaddle], [pSaddle, pNut], [pNut, pRoller]]) {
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
