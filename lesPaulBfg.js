import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { carvedBody } from './carvedBody.js'
import { bobbinGeometry } from './pickups.js'
import {
  heightCanvasToNormalTexture,
  getWoodPBR,
  applyFlamedChatoyanceShader,
  createMetalMaterial,
  createPlasticMaterial,
  createContactShadow,
  mulberry32
} from './materials.js'

// ============================================================================
// GIBSON LES PAUL BFG — TRANSPARENT CHERRY (2007–2008)
// Modeled directly from reference photos (front, full, angled & pickup macro):
// - 628.65mm (24.75") scale, 43mm nut, 305mm (12") radius, 22 frets
// - Carved single-cutaway archtop with signature unsanded BFG CNC-grooved
//   bookmatched flamed maple top in raw matte/satin Transparent Cherry with
//   worn pale edges & exposed natural maple rim lip over dark satin mahogany
// - Unbound streaky rosewood fretboard with NO front inlays (side dots only)
// - Cream soapbar P-90 neck pickup + open-coil Zebra Burstbucker 3 bridge
//   humbucker (black neck bobbin / cream bridge bobbin) in cream ring
// - Distressed satin-chrome Tune-o-Matic bridge & Stopbar tailpiece
// - Upper-bout Rhythm/Treble toggle (bare chrome bat) + 3 turned dark-wood
//   knobs + lower cream-tip toggle switch
// - Matte charcoal open-book 3+3 Gibson headstock with silver Gibson /
//   Les Paul BFG script and 3+3 satin-chrome Grover kidney-bean tuners
// ============================================================================

const SCALE = 0.62865
const BRIDGE_Y = -0.145
const TAIL_Y = -0.186
const NUT_Y = BRIDGE_Y + SCALE // +0.48365
const BODY_THICK = 0.056       // 56mm at carved archtop crown (~44mm at outer rim)
const NUT_W = 0.043
const FB_END_W = 0.057
const FB_RADIUS = 0.305        // 12" Gibson fretboard radius
const FB_BASE_Z = 0.0074
const FB_CROWN = 0.0022

function fretY(n) {
  return NUT_Y - SCALE * (1 - Math.pow(2, -n / 12))
}
const FB_END_Y = fretY(22) - 0.006 // ~ +0.0253

function neckWidthAtY(y) {
  const t = T.MathUtils.clamp((NUT_Y - y) / (NUT_Y - FB_END_Y), 0, 1)
  return T.MathUtils.lerp(NUT_W, FB_END_W, t)
}

function fbSurfaceZ(x) {
  const drop = FB_RADIUS - Math.sqrt(Math.max(0.0001, FB_RADIUS * FB_RADIUS - x * x))
  return FB_BASE_Z + FB_CROWN - drop
}

// Classic Gibson Les Paul single-cutaway silhouette (mm relative to y=0, +3mm roll)
const LP_OUTLINE_MM = [
  [-28, 114],
  [ 28,  98],
  // Crisp single-cutaway horn
  [ 34,  62],
  [ 48,  45],
  [ 68,  44],
  [ 86,  60],
  [ 96,  77],
  [104,  80], // Pointed-rounded Les Paul horn tip
  [112,  66],
  [114,  34],
  [104,  -6],
  [ 98, -32], // Treble waist
  [114, -72],
  [148, -124],
  [167, -174],
  [166, -220],
  [144, -264],
  [ 98, -296],
  [ 44, -310],
  [  0, -313], // Classic Les Paul bottom bout
  [-44, -310],
  [-98, -296],
  [-144, -264],
  [-166, -220],
  [-167, -174],
  [-146, -122],
  [-110, -68],
  [-96, -28], // Bass waist
  [-108,  14],
  [-126,  60],
  [-124,  96],
  [-100, 118], // Full rounded Les Paul upper bass shoulder
  [ -62, 120]
]

// Smooth Les Paul carved archtop dome drop (0 at central bridge/pickup crown, ~11.5mm at outer rim)
function lpTopDrop(x, y) {
  const dLower = Math.hypot(x / 0.168, (y + 0.168) / 0.162)
  const dUpper = Math.hypot((x + 0.012) / 0.132, (y - 0.015) / 0.132)
  const r = Math.min(dLower, dUpper)
  // Smooth archtop bell curve with subtle perimeter recurve plateau
  const arch = T.MathUtils.smoothstep(r, 0.28, 0.96)
  // Subtle BFG rough-milled concentric CNC step ripple (~0.25mm)
  const ripple = Math.sin(r * 44) * 0.00022 * T.MathUtils.smoothstep(r, 0.20, 0.72)
  return 0.0115 * arch + ripple
}

function topZ(x, y) {
  return -lpTopDrop(x, y)
}

function topSlopeQuat(x, y) {
  const h = 0.002
  const dzdx = (topZ(x + h, y) - topZ(x - h, y)) / (2 * h)
  const dzdy = (topZ(x, y + h) - topZ(x, y - h)) / (2 * h)
  const n = new T.Vector3(-dzdx, -dzdy, 1).normalize()
  return new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), n)
}

// ============================================================================
// 1. PROCEDURAL PBR TEXTURES (RAW CHERRY BFG FLAMED MAPLE, MAHOGANY, HEADSTOCK)
// ============================================================================

function createBfgCherryTopTextures() {
  const w = 1024, h = 1024
  const dCanvas = document.createElement('canvas')
  dCanvas.width = w; dCanvas.height = h
  const ctx = dCanvas.getContext('2d')

  const hCanvas = document.createElement('canvas')
  hCanvas.width = w; hCanvas.height = h
  const hCtx = hCanvas.getContext('2d')

  const rand = mulberry32(200708)

  // Raw satin Transparent Cherry stain over figured maple (lighter faded rose-salmon edges!)
  const rad = ctx.createRadialGradient(w * 0.50, h * 0.54, w * 0.08, w * 0.50, h * 0.54, w * 0.52)
  rad.addColorStop(0.00, '#c9383c')
  rad.addColorStop(0.55, '#be3338')
  rad.addColorStop(0.78, '#c65054')
  rad.addColorStop(0.92, '#c87774')
  rad.addColorStop(1.00, '#d29e8c')
  ctx.fillStyle = rad
  ctx.fillRect(0, 0, w, h)

  hCtx.fillStyle = '#808080'
  hCtx.fillRect(0, 0, w, h)

  // Bold organic bookmatched tiger-flame maple stripes (matching Photos 2, 8, 10, 14!)
  for (let y = 0; y < h; y += 2) {
    const tY = y / h
    // Deep, high-contrast wavy maple flame ridges!
    const waveL =
      Math.sin(y * 0.135) * 0.50 +
      Math.sin(y * 0.275 + 1.4) * 0.30 +
      Math.cos(y * 0.068 + 0.3) * 0.20
    const waveR =
      Math.sin(y * 0.132 + 0.7) * 0.50 +
      Math.sin(y * 0.268 + 2.6) * 0.30 +
      Math.cos(y * 0.071 + 1.9) * 0.20

    for (let side = 0; side < 2; side++) {
      const val = side === 0 ? waveL : waveR
      const x0 = side === 0 ? 0 : w / 2
      const bw = w / 2
      const bend = Math.sin(y * 0.025 + side * 1.9) * 14
      const slant = side === 0 ? -10 : 10

      if (val > 0) {
        // Pale creamy-peach maple highlights glowing through thin cherry stain
        const a = Math.pow(val, 1.15) * (0.34 + 0.08 * Math.sin(tY * Math.PI))
        ctx.strokeStyle = `rgba(255, 224, 198, ${a})`
      } else {
        // Rich cherry-crimson valleys
        ctx.strokeStyle = `rgba(116, 16, 22, ${-val * 0.38})`
      }
      ctx.lineWidth = 2.8
      ctx.beginPath()
      ctx.moveTo(x0, y)
      ctx.quadraticCurveTo(x0 + bw * 0.5, y + bend, x0 + bw, y + slant)
      ctx.stroke()

      const hv = Math.round(128 + val * 36)
      hCtx.strokeStyle = `rgb(${hv},${hv},${hv})`
      hCtx.lineWidth = 2.6
      hCtx.stroke()
    }
  }

  // Signature BFG rough-milled CNC concentric scalloped ridges (subtle tactile grooves!)
  for (let r = 80; r < 560; r += 11) {
    ctx.strokeStyle = 'rgba(255, 232, 214, 0.075)'
    ctx.lineWidth = 2.0
    ctx.beginPath()
    ctx.ellipse(w * 0.50, h * 0.62, r * 0.92, r * 1.05, 0, 0, Math.PI * 2)
    ctx.stroke()

    hCtx.strokeStyle = 'rgba(182, 182, 182, 0.34)'
    hCtx.lineWidth = 2.2
    hCtx.beginPath()
    hCtx.ellipse(w * 0.50, h * 0.62, r * 0.92, r * 1.05, 0, 0, Math.PI * 2)
    hCtx.stroke()
  }

  // Fine vertical raw maple wood fibers + subtle worn chalky forearm patina on lower bass rim
  for (let i = 0; i < 650; i++) {
    const x = rand() * w
    ctx.strokeStyle = rand() > 0.45
      ? `rgba(128, 28, 28, ${0.05 + rand() * 0.08})`
      : `rgba(255, 232, 206, ${0.04 + rand() * 0.07})`
    ctx.lineWidth = 0.7 + rand() * 1.4
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + (rand() - 0.5) * 14, h * 0.33, x + (rand() - 0.5) * 14, h * 0.66, x, h)
    ctx.stroke()
  }

  // Authentic play-worn frosted pale fade along bass forearm area (Photos 2 & 10)
  const wear = ctx.createRadialGradient(w * 0.14, h * 0.68, 10, w * 0.18, h * 0.68, w * 0.24)
  wear.addColorStop(0.0, 'rgba(226, 204, 186, 0.32)')
  wear.addColorStop(0.55, 'rgba(220, 186, 174, 0.12)')
  wear.addColorStop(1.0, 'rgba(220, 186, 174, 0.0)')
  ctx.fillStyle = wear
  ctx.fillRect(0, 0, w, h)

  // Crisp bookmatch centerline seam (clearly visible in Photo 2!)
  ctx.fillStyle = 'rgba(105, 26, 24, 0.28)'
  ctx.fillRect(w * 0.5 - 0.9, 0, 1.8, h)

  const map = new T.CanvasTexture(dCanvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const normalMap = heightCanvasToNormalTexture(hCanvas, 1.55, false)
  return { map, normalMap }
}

function createBfgMahoganyTextures() {
  const w = 1024, h = 1024
  const dCanvas = document.createElement('canvas')
  dCanvas.width = w; dCanvas.height = h
  const ctx = dCanvas.getContext('2d')

  const hCanvas = document.createElement('canvas')
  hCanvas.width = w; hCanvas.height = h
  const hCtx = hCanvas.getContext('2d')

  const rand = mulberry32(990708)

  ctx.fillStyle = '#3c251c'
  ctx.fillRect(0, 0, w, h)
  hCtx.fillStyle = '#848484'
  hCtx.fillRect(0, 0, w, h)

  for (let i = 0; i < 380; i++) {
    const x = rand() * w
    ctx.strokeStyle = rand() > 0.45
      ? `rgba(22, 12, 8, ${0.14 + rand() * 0.22})`
      : `rgba(88, 52, 36, ${0.10 + rand() * 0.16})`
    ctx.lineWidth = 1.5 + rand() * 11
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + (rand() - 0.5) * 18, h * 0.33, x + (rand() - 0.5) * 18, h * 0.66, x, h)
    ctx.stroke()
  }
  for (let i = 0; i < 12000; i++) {
    const px = rand() * w, py = rand() * h, len = 4 + rand() * 22
    const a = 0.16 + rand() * 0.30
    ctx.fillStyle = `rgba(18, 9, 6, ${a})`
    ctx.fillRect(px, py, 0.85, len)
    hCtx.fillStyle = `rgba(38, 38, 38, ${a})`
    hCtx.fillRect(px, py, 0.85, len)
  }

  const map = new T.CanvasTexture(dCanvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  const normalMap = heightCanvasToNormalTexture(hCanvas, 1.9, true)
  return { map, normalMap }
}

function makeCanvasTex(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, w, h)
  draw(ctx, w, h)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// ============================================================================
// 2. BUILD GIBSON LES PAUL BFG (TRANSPARENT CHERRY)
// ============================================================================

export function buildLesPaulBfg() {
  const group = new T.Group()
  group.rotation.set(0.04, -0.18, 0)
  group.position.y = -0.055

  const topTex = createBfgCherryTopTextures()
  const mahogTex = createBfgMahoganyTextures()
  const rosewoodPBR = getWoodPBR('rosewood')
  const walnutPBR = getWoodPBR('walnut')

  // Raw matte/satin Transparent Cherry carved maple top (unsanded BFG feel + chatoyance!)
  const bfgTopMat = applyFlamedChatoyanceShader(
    new T.MeshPhysicalMaterial({
      map: topTex.map,
      normalMap: topTex.normalMap,
      normalScale: new T.Vector2(0.55, 0.55),
      roughness: 0.56,
      metalness: 0.0,
      clearcoat: 0.14,
      clearcoatRoughness: 0.44
    }),
    0.18
  )

  // Raw unstained natural maple lip along carved perimeter (no plastic binding!)
  const rawMapleRimMat = new T.MeshStandardMaterial({
    color: 0xd9be98,
    roughness: 0.62,
    metalness: 0.0
  })

  // Raw satin dark mahogany back, sides & set-in neck
  const mahoganyMat = new T.MeshPhysicalMaterial({
    map: mahogTex.map,
    normalMap: mahogTex.normalMap,
    normalScale: new T.Vector2(0.58, 0.58),
    roughness: 0.60,
    metalness: 0.0,
    clearcoat: 0.12,
    clearcoatRoughness: 0.48
  })

  // Unbound medium-chocolate streaky Rosewood fretboard
  const rosewoodMat = new T.MeshPhysicalMaterial({
    map: rosewoodPBR.map,
    normalMap: rosewoodPBR.normalMap,
    normalScale: new T.Vector2(0.60, 0.60),
    roughnessMap: rosewoodPBR.roughnessMap,
    color: 0x996b52,
    roughness: 0.64,
    clearcoat: 0.10,
    clearcoatRoughness: 0.48
  })

  // Turned dark walnut/rosewood wooden knobs (Photos 2 & 10)
  const woodKnobMat = new T.MeshPhysicalMaterial({
    map: walnutPBR.map,
    normalMap: walnutPBR.normalMap,
    normalScale: new T.Vector2(0.55, 0.55),
    color: 0x70513f,
    roughness: 0.52,
    clearcoat: 0.22,
    clearcoatRoughness: 0.38
  })

  // Distressed satin-pewter / brushed chrome BFG hardware
  const agedChromeMat = new T.MeshPhysicalMaterial({
    color: 0xc2c7cf,
    metalness: 0.90,
    roughness: 0.30,
    clearcoat: 0.10,
    clearcoatRoughness: 0.28
  })
  const fretChromeMat = createMetalMaterial('chrome')
  const creamPlastic = createPlasticMaterial(0xf2e4c2, false)
  const blackBobbinMat = createPlasticMaterial(0x16171c, false)
  const blackPlastic = createPlasticMaterial(0x131418, true)
  const charcoalHeadMat = new T.MeshPhysicalMaterial({
    color: 0x2c2f36,
    roughness: 0.54,
    metalness: 0.04,
    clearcoat: 0.16,
    clearcoatRoughness: 0.42
  })
  const darkRecessMat = new T.MeshStandardMaterial({ color: 0x09090b, roughness: 0.92 })
  const woundStringMat = new T.MeshStandardMaterial({ color: 0xcbd0d8, metalness: 0.92, roughness: 0.30 })
  const plainStringMat = new T.MeshStandardMaterial({ color: 0xedf1f7, metalness: 0.98, roughness: 0.14 })

  const screwGeo = new T.CylinderGeometry(0.0014, 0.0014, 0.001, 10)
  screwGeo.rotateX(Math.PI / 2)

  // --------------------------------------------------------------------------
  // A. CARVED ARCHTOP LES PAUL BODY (RAW CHERRY MAPLE CAP + DARK MAHOGANY BACK)
  // --------------------------------------------------------------------------
  const bodyGeo = carvedBody(LP_OUTLINE_MM, {
    thickness: BODY_THICK,
    radius: 0.0028,
    backRadius: 0.0045,
    cap: 0.0052,
    drop: lpTopDrop,
    lift: () => 0
  })
  const bodyMesh = new T.Mesh(bodyGeo, [bfgTopMat, rawMapleRimMat, mahoganyMat])
  bodyMesh.castShadow = true
  bodyMesh.receiveShadow = true
  group.add(bodyMesh)

  // --------------------------------------------------------------------------
  // B. SET-IN MAHOGANY NECK + UNBOUND ROSEWOOD BOARD (22 FRETS, NO INLAYS!)
  // --------------------------------------------------------------------------
  {
    const segY = 30, segU = 18
    const positions = [], uvs = [], indices = []
    for (let j = 0; j <= segY; j++) {
      const ty = j / segY
      const y = T.MathUtils.lerp(0.068, NUT_Y + 0.006, ty)
      const halfW = neckWidthAtY(y) * 0.5
      const heelBlend = Math.pow(1 - T.MathUtils.clamp(ty * 4.5, 0, 1), 2)
      const neckDepth = T.MathUtils.lerp(0.0215, 0.0175, ty) + heelBlend * 0.028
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

  // Unbound 12"-radius Rosewood Fretboard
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
  const fbMesh = new T.Mesh(fbGeo, rosewoodMat)
  fbMesh.receiveShadow = true
  fbGroup.add(fbMesh)

  for (const s of [-1, 1]) {
    const sPos = []
    for (let i = 0; i <= 1; i++) {
      const y = i === 0 ? FB_END_Y : NUT_Y
      const x = s * neckWidthAtY(y) * 0.5
      sPos.push(x, y, fbSurfaceZ(x), x, y, -0.002)
    }
    const sGeo = new T.BufferGeometry()
    sGeo.setAttribute('position', new T.Float32BufferAttribute(sPos, 3))
    sGeo.setIndex(s > 0 ? [0, 1, 2, 1, 3, 2] : [1, 0, 2, 3, 1, 2])
    sGeo.computeVertexNormals()
    fbGroup.add(new T.Mesh(sGeo, rosewoodMat))
  }
  const fbCap = new T.Mesh(new T.BoxGeometry(FB_END_W, 0.0022, FB_BASE_Z + 0.004), rosewoodMat)
  fbCap.position.set(0, FB_END_Y, (FB_BASE_Z - 0.002) * 0.5)
  fbGroup.add(fbCap)

  // 22 Medium-Jumbo Frets + White Side Dots ONLY (no face inlays on BFG!)
  const sdGeo = new T.CylinderGeometry(0.0010, 0.0010, 0.0006, 12)
  sdGeo.rotateZ(Math.PI / 2)
  for (let n = 1; n <= 22; n++) {
    const fy = fretY(n)
    const halfW = neckWidthAtY(fy) * 0.5 - 0.0005
    const pts = []
    for (let k = 0; k <= 10; k++) {
      const x = T.MathUtils.lerp(-halfW, halfW, k / 10)
      pts.push(new T.Vector3(x, fy, fbSurfaceZ(x) + 0.0006))
    }
    fbGroup.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 12, 0.00086, 8, false), fretChromeMat))

    if ([3, 5, 7, 9, 12, 15, 17, 19, 21].includes(n)) {
      const yMid = (fretY(n - 1) + fy) * 0.5
      const xEdge = -neckWidthAtY(yMid) * 0.5 - 0.0002
      for (const dy of n === 12 ? [-0.0028, 0.0028] : [0]) {
        const sd = new T.Mesh(sdGeo, creamPlastic)
        sd.position.set(xEdge, yMid + dy, FB_BASE_Z * 0.56)
        fbGroup.add(sd)
      }
    }
  }

  // 43mm Black Nut
  const nutMesh = new T.Mesh(new RoundedBoxGeometry(NUT_W + 0.0006, 0.0046, 0.0068, 2, 0.0007), blackPlastic)
  nutMesh.position.set(0, NUT_Y + 0.0022, FB_BASE_Z + 0.0026)
  fbGroup.add(nutMesh)

  // --------------------------------------------------------------------------
  // C. GIBSON OPEN-BOOK 3+3 MATTE CHARCOAL HEADSTOCK + GROVER TUNERS
  // --------------------------------------------------------------------------
  const HEAD_ANGLE = T.MathUtils.degToRad(15.5)
  const headGroup = new T.Group()
  headGroup.position.set(0, NUT_Y + 0.004, FB_BASE_Z + 0.0002)
  headGroup.rotation.x = -HEAD_ANGLE
  group.add(headGroup)

  // Iconic Gibson open-book moustache silhouette
  const headShape = new T.Shape()
  headShape.moveTo(-0.0215, 0.000)
  headShape.quadraticCurveTo(-0.029, 0.024, -0.036, 0.044)
  headShape.lineTo(-0.042, 0.160)
  headShape.quadraticCurveTo(-0.030, 0.172, -0.014, 0.165)
  headShape.quadraticCurveTo( 0.000, 0.159,  0.014, 0.165)
  headShape.quadraticCurveTo( 0.030, 0.172,  0.042, 0.160)
  headShape.lineTo( 0.036, 0.044)
  headShape.quadraticCurveTo( 0.029, 0.024,  0.0215, 0.000)
  headShape.closePath()

  const HEAD_THICK = 0.016
  const headFrontGeo = new T.ExtrudeGeometry(headShape, {
    depth: 0.0018, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.0005, bevelThickness: 0.0005
  })
  headFrontGeo.translate(0, 0, -0.0023)
  headGroup.add(new T.Mesh(headFrontGeo, charcoalHeadMat))

  const headBackGeo = new T.ExtrudeGeometry(headShape, {
    depth: HEAD_THICK - 0.0036, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.0006, bevelThickness: 0.0006
  })
  headBackGeo.translate(0, 0, -HEAD_THICK + 0.0006)
  headGroup.add(new T.Mesh(headBackGeo, mahoganyMat))

  // Silver-grey silkscreen "Gibson" + vertical "Les Paul BFG" (matches Photo 3!)
  const headDecalTex = makeCanvasTex(512, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#d4d6dc'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'italic 900 108px Georgia, "Times New Roman", serif'
    ctx.fillText('Gibson', w * 0.5, h * 0.155)
    ctx.save()
    ctx.translate(w * 0.5, h * 0.55)
    ctx.rotate(-Math.PI / 2)
    ctx.fillStyle = '#c8cbd2'
    ctx.font = 'italic 500 72px "Snell Roundhand", "Brush Script MT", Georgia, serif'
    ctx.fillText('Les Paul', 0, -4)
    ctx.font = '700 28px Arial, sans-serif'
    ctx.fillText('BFG', 105, 34)
    ctx.restore()
  })
  const headDecal = new T.Mesh(
    new T.PlaneGeometry(0.068, 0.145),
    new T.MeshBasicMaterial({ map: headDecalTex, transparent: true, alphaTest: 0.05, depthWrite: false })
  )
  headDecal.position.set(0, 0.088, 0.0006)
  headGroup.add(headDecal)

  // Raw truss-rod access pocket just above the nut (no cover on BFG)
  const trPocket = new T.Mesh(new RoundedBoxGeometry(0.011, 0.019, 0.0008, 2, 0.003), darkRecessMat)
  trPocket.position.set(0, 0.016, 0.0002)
  headGroup.add(trPocket)

  // 3+3 Satin-Chrome Grover Kidney-Bean Tuners
  const mHead = new T.Matrix4().compose(headGroup.position, headGroup.quaternion, headGroup.scale)
  const tunerPostWorld = []
  const tunerYs = [0.056, 0.092, 0.128]
  for (let i = 0; i < 6; i++) {
    const isBass = i < 3
    const s = isBass ? -1 : 1
    const k = isBass ? i : 5 - i
    const ty = tunerYs[k]
    const tx = s * (0.0235 + k * 0.0022)

    const tg = new T.Group()
    tg.position.set(tx, ty, 0)
    headGroup.add(tg)

    // Hex bushing + washer + string post on front
    const washer = new T.Mesh(new T.CylinderGeometry(0.0062, 0.0062, 0.0012, 24), agedChromeMat)
    washer.rotation.x = Math.PI / 2; washer.position.z = 0.0006; tg.add(washer)
    const hexNut = new T.Mesh(new T.CylinderGeometry(0.0048, 0.0048, 0.0024, 6), agedChromeMat)
    hexNut.rotation.x = Math.PI / 2; hexNut.position.z = 0.0022; tg.add(hexNut)
    const post = new T.Mesh(new T.CylinderGeometry(0.0029, 0.0029, 0.010, 20), agedChromeMat)
    post.rotation.x = Math.PI / 2; post.position.z = 0.0072; tg.add(post)

    const wrapMat = isBass ? woundStringMat : plainStringMat
    for (let w = 0; w < 3; w++) {
      const wrap = new T.Mesh(new T.TorusGeometry(0.0031, 0.00038, 6, 18), wrapMat)
      wrap.position.z = 0.0068 + w * 0.00072
      tg.add(wrap)
    }

    // Rear Grover sealed teardrop housing + shaft + kidney-bean button
    const housing = new T.Mesh(new RoundedBoxGeometry(0.016, 0.017, 0.011, 3, 0.0035), agedChromeMat)
    housing.position.set(s * 0.002, 0, -HEAD_THICK - 0.0052)
    tg.add(housing)
    const shaft = new T.Mesh(new T.CylinderGeometry(0.0022, 0.0022, 0.024, 14), agedChromeMat)
    shaft.rotation.z = Math.PI / 2
    shaft.position.set(s * 0.018, 0, -HEAD_THICK - 0.0052)
    tg.add(shaft)
    const kidney = new T.Mesh(new T.SphereGeometry(0.0085, 18, 14), agedChromeMat)
    kidney.scale.set(0.58, 1.18, 0.72)
    kidney.position.set(s * 0.032, 0, -HEAD_THICK - 0.0052)
    kidney.rotation.x = [0.3, -0.35, 0.55, -0.25, 0.45, -0.4][i]
    tg.add(kidney)

    tunerPostWorld[i] = new T.Vector3(tx - s * 0.0028, ty, 0.0076).applyMatrix4(mHead)
  }

  // --------------------------------------------------------------------------
  // D. PICKUPS: CREAM SOAPBAR P-90 (NECK) + ZEBRA BURSTBUCKER 3 IN CREAM RING (BRIDGE)
  // --------------------------------------------------------------------------
  const saddleSpacing = 0.0104
  const nutSpacing = 0.0070

  // 1. Cream Soapbar P-90 (Neck, y = -0.004)
  {
    const py = -0.004
    const pz = topZ(0, py)
    const p90 = new T.Group()
    p90.position.set(0, py, pz)
    group.add(p90)

    const ao = createContactShadow(0.098, 0.048, 0.50)
    ao.position.z = 0.0002; p90.add(ao)

    // Dark routed recess edge
    const route = new T.Mesh(new RoundedBoxGeometry(0.088, 0.0365, 0.002, 2, 0.005), darkRecessMat)
    route.position.z = 0.0004; p90.add(route)

    // Sculpted cream soapbar cover
    const cover = new T.Mesh(new RoundedBoxGeometry(0.085, 0.0345, 0.0125, 4, 0.0046), creamPlastic)
    cover.position.z = 0.0058
    cover.castShadow = true; cover.receiveShadow = true
    p90.add(cover)

    // 6 chrome slotted polepiece screws along centerline
    for (let i = 0; i < 6; i++) {
      const px = (i - 2.5) * 0.0099
      const pole = new T.Mesh(new T.CylinderGeometry(0.0024, 0.0024, 0.0016, 16), agedChromeMat)
      pole.rotation.x = Math.PI / 2; pole.position.set(px, 0, 0.0124)
      p90.add(pole)
      const slot = new T.Mesh(new T.BoxGeometry(0.0042, 0.00055, 0.0003), darkRecessMat)
      slot.position.set(px, 0, 0.0133); slot.rotation.z = [0.2, -0.5, 0.8, -0.2, 0.4, -0.7][i]
      p90.add(slot)
    }
    // 2 direct-mount height screws between strings 2–3 and 4–5 (visible in Photo 8!)
    for (const mx of [-0.010, 0.010]) {
      const ms = new T.Mesh(new T.CylinderGeometry(0.0017, 0.0017, 0.0012, 12), agedChromeMat)
      ms.rotation.x = Math.PI / 2; ms.position.set(mx, 0, 0.0123)
      p90.add(ms)
    }
  }

  // 2. Open-Coil Zebra Burstbucker 3 Humbucker in Cream Ring (Bridge, y = -0.096)
  {
    const py = -0.096
    const pz = topZ(0, py)
    const hb = new T.Group()
    hb.position.set(0, py, pz)
    group.add(hb)

    const ao = createContactShadow(0.104, 0.058, 0.52)
    ao.position.z = 0.0002; hb.add(ao)

    // Cream angled Les Paul mounting ring (outer frame with inner cutout)
    const ringOuter = new T.Shape()
    const rw = 0.0455, rh = 0.0225, rr = 0.0024
    ringOuter.moveTo(-rw + rr, -rh)
    ringOuter.lineTo(rw - rr, -rh); ringOuter.quadraticCurveTo(rw, -rh, rw, -rh + rr)
    ringOuter.lineTo(rw, rh - rr); ringOuter.quadraticCurveTo(rw, rh, rw - rr, rh)
    ringOuter.lineTo(-rw + rr, rh); ringOuter.quadraticCurveTo(-rw, rh, -rw, rh - rr)
    ringOuter.lineTo(-rw, -rh + rr); ringOuter.quadraticCurveTo(-rw, -rh, -rw + rr, -rh)
    const ringHole = new T.Path()
    const hw = 0.0365, hh = 0.0195
    ringHole.moveTo(-hw, -hh); ringHole.lineTo(hw, -hh); ringHole.lineTo(hw, hh); ringHole.lineTo(-hw, hh); ringHole.closePath()
    ringOuter.holes.push(ringHole)

    const ringGeo = new T.ExtrudeGeometry(ringOuter, {
      depth: 0.0085, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.0005, bevelThickness: 0.0005
    })
    const ringMesh = new T.Mesh(ringGeo, creamPlastic)
    ringMesh.castShadow = true; ringMesh.receiveShadow = true
    hb.add(ringMesh)

    // Dark cavity inside ring
    const cav = new T.Mesh(new T.BoxGeometry(0.074, 0.040, 0.004), darkRecessMat)
    cav.position.z = 0.002; hb.add(cav)

    // 4 corner ring mounting screws + 2 center pickup height screws
    for (const sx of [-0.041, 0.041]) {
      for (const sy of [-0.0185, 0.0185]) {
        const sc = new T.Mesh(screwGeo, agedChromeMat)
        sc.position.set(sx, sy, 0.0094); hb.add(sc)
      }
      const hs = new T.Mesh(screwGeo, agedChromeMat)
      hs.position.set(sx, 0, 0.0094); hb.add(hs)
    }

    // Zebra bobbins: TOP (neck-facing, +y) = BLACK slug coil; BOTTOM (bridge-facing, -y) = CREAM screw coil!
    const bobGeo = bobbinGeometry(0.0685, 0.0176, 0.0105)
    const neckBobbin = new T.Mesh(bobGeo, blackBobbinMat)
    neckBobbin.position.set(0, 0.0092, 0.0072); neckBobbin.castShadow = true
    hb.add(neckBobbin)

    const bridgeBobbin = new T.Mesh(bobGeo, creamPlastic)
    bridgeBobbin.position.set(0, -0.0092, 0.0072); bridgeBobbin.castShadow = true
    hb.add(bridgeBobbin)

    for (let i = 0; i < 6; i++) {
      const px = (i - 2.5) * 0.0102
      // Flush steel slugs on black neck-facing bobbin
      const slug = new T.Mesh(new T.CylinderGeometry(0.0024, 0.0024, 0.0008, 16), agedChromeMat)
      slug.rotation.x = Math.PI / 2; slug.position.set(px, 0.0092, 0.0126)
      hb.add(slug)
      // Slotted pole screws on cream bridge-facing bobbin
      const pScrew = new T.Mesh(new T.CylinderGeometry(0.0025, 0.0025, 0.0014, 16), agedChromeMat)
      pScrew.rotation.x = Math.PI / 2; pScrew.position.set(px, -0.0092, 0.0128)
      hb.add(pScrew)
      const pSlot = new T.Mesh(new T.BoxGeometry(0.0044, 0.0005, 0.0003), darkRecessMat)
      pSlot.position.set(px, -0.0092, 0.0136); pSlot.rotation.z = [0.3, -0.4, 0.7, -0.3, 0.5, -0.6][i]
      hb.add(pSlot)
    }
  }

  // --------------------------------------------------------------------------
  // E. TUNE-O-MATIC BRIDGE + STOPBAR TAILPIECE (DISTRESSED SATIN CHROME)
  // --------------------------------------------------------------------------
  const tomZ = topZ(0, BRIDGE_Y)
  const tomGroup = new T.Group()
  tomGroup.position.set(0, BRIDGE_Y, tomZ)
  tomGroup.rotation.z = 0.032 // Subtle Gibson treble-forward intonation slant!
  group.add(tomGroup)

  const tomAO = createContactShadow(0.096, 0.026, 0.55)
  tomAO.position.z = 0.0002; tomGroup.add(tomAO)

  // Tune-o-Matic bridge body + 2 thumbwheels & posts
  const tomBar = new T.Mesh(new RoundedBoxGeometry(0.084, 0.0115, 0.0086, 3, 0.0016), agedChromeMat)
  tomBar.position.z = 0.0098; tomBar.castShadow = true; tomBar.receiveShadow = true
  tomGroup.add(tomBar)
  const tomSlot = new T.Mesh(new T.BoxGeometry(0.068, 0.0076, 0.0036), darkRecessMat)
  tomSlot.position.z = 0.0128; tomGroup.add(tomSlot)

  for (const sx of [-0.037, 0.037]) {
    const post = new T.Mesh(new T.CylinderGeometry(0.0026, 0.0026, 0.016, 16), agedChromeMat)
    post.rotation.x = Math.PI / 2; post.position.set(sx, 0, 0.0072); tomGroup.add(post)
    const wheel = new T.Mesh(new T.CylinderGeometry(0.0072, 0.0072, 0.0022, 24), agedChromeMat)
    wheel.rotation.x = Math.PI / 2; wheel.position.set(sx, 0, 0.0044); tomGroup.add(wheel)
    const bushing = new T.Mesh(new T.CylinderGeometry(0.0046, 0.0046, 0.0012, 18), agedChromeMat)
    bushing.rotation.x = Math.PI / 2; bushing.position.set(sx, 0, 0.0006); tomGroup.add(bushing)
  }

  // 6 Tune-o-Matic individual saddles + front intonation screw heads
  for (let i = 0; i < 6; i++) {
    const sx = (i - 2.5) * saddleSpacing
    const comp = [0.0012, 0.0004, -0.0004, 0.0010, 0.0002, -0.0008][i]
    const saddle = new T.Mesh(new RoundedBoxGeometry(0.0054, 0.0042, 0.0048, 2, 0.0006), agedChromeMat)
    saddle.position.set(sx, comp, 0.0136); tomGroup.add(saddle)
    const iScrew = new T.Mesh(new T.CylinderGeometry(0.0013, 0.0013, 0.0014, 10), agedChromeMat)
    iScrew.position.set(sx, 0.0062, 0.0112); tomGroup.add(iScrew)
  }

  // Stopbar Tailpiece (y = TAIL_Y = -0.186)
  const tailZ = topZ(0, TAIL_Y)
  const tailGroup = new T.Group()
  tailGroup.position.set(0, TAIL_Y, tailZ)
  group.add(tailGroup)

  const tailAO = createContactShadow(0.114, 0.030, 0.52)
  tailAO.position.z = 0.0002; tailGroup.add(tailAO)

  const tailBar = new T.Mesh(new RoundedBoxGeometry(0.100, 0.0165, 0.0108, 4, 0.0048), agedChromeMat)
  tailBar.position.z = 0.0068; tailBar.castShadow = true; tailBar.receiveShadow = true
  tailGroup.add(tailBar)

  for (const sx of [-0.041, 0.041]) {
    const stud = new T.Mesh(new T.CylinderGeometry(0.0062, 0.0062, 0.0135, 22), agedChromeMat)
    stud.rotation.x = Math.PI / 2; stud.position.set(sx, 0, 0.0065); tailGroup.add(stud)
    const studSlot = new T.Mesh(new T.BoxGeometry(0.010, 0.0015, 0.0008), darkRecessMat)
    studSlot.position.set(sx, 0, 0.0133); studSlot.rotation.z = sx < 0 ? 0.25 : -0.35; tailGroup.add(studSlot)
  }

  // --------------------------------------------------------------------------
  // F. CONTROLS: UPPER RHYTHM/TREBLE TOGGLE + 3 WOODEN KNOBS + LOWER CREAM-TIP TOGGLE
  // --------------------------------------------------------------------------
  // 1. Upper bass-bout toggle with cream Rhythm/Treble poker chip & bare chrome bat handle!
  {
    const tx = -0.082, ty = 0.062
    const tg = new T.Group()
    tg.position.set(tx, ty, topZ(tx, ty))
    tg.quaternion.copy(topSlopeQuat(tx, ty))
    group.add(tg)

    const chipTex = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#efe0bc'
      ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.48, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = 'rgba(120, 96, 62, 0.35)'
      ctx.lineWidth = 4; ctx.stroke()
      ctx.fillStyle = '#6c563a'
      ctx.font = '700 26px Arial, sans-serif'
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText('RHYTHM', w / 2, h * 0.19)
      ctx.fillText('TREBLE', w / 2, h * 0.82)
    })
    const chip = new T.Mesh(
      new T.CylinderGeometry(0.0165, 0.0165, 0.0012, 32).rotateX(Math.PI / 2),
      [creamPlastic, new T.MeshPhysicalMaterial({ map: chipTex, roughness: 0.32, clearcoat: 0.4 }), creamPlastic]
    )
    chip.position.z = 0.0006; tg.add(chip)

    const knurlNut = new T.Mesh(new T.CylinderGeometry(0.0068, 0.0068, 0.0024, 24), agedChromeMat)
    knurlNut.rotation.x = Math.PI / 2; knurlNut.position.z = 0.0022; tg.add(knurlNut)
    const sleeve = new T.Mesh(new T.CylinderGeometry(0.0046, 0.0046, 0.004, 18), agedChromeMat)
    sleeve.rotation.x = Math.PI / 2; sleeve.position.z = 0.0042; tg.add(sleeve)

    // Bare chrome metal bat toggle lever (matches Photos 2, 10, 14!)
    const lever = new T.Group()
    lever.position.z = 0.0052
    lever.rotation.x = 0.25
    tg.add(lever)
    const bat = new T.Mesh(new T.CylinderGeometry(0.0026, 0.0015, 0.0155, 16), agedChromeMat)
    bat.rotation.x = Math.PI / 2; bat.position.z = 0.0078; lever.add(bat)
    const batTip = new T.Mesh(new T.SphereGeometry(0.0026, 14, 12), agedChromeMat)
    batTip.position.z = 0.0155; lever.add(batTip)
  }

  // 2. Three Turned Dark Wooden Knobs (Photos 2, 10, 14)
  for (const [kx, ky] of [[0.068, -0.180], [0.116, -0.158], [0.126, -0.214]]) {
    const kg = new T.Group()
    kg.position.set(kx, ky, topZ(kx, ky))
    kg.quaternion.copy(topSlopeQuat(kx, ky))
    group.add(kg)

    const kAO = createContactShadow(0.036, 0.036, 0.52)
    kAO.position.z = 0.0003; kg.add(kAO)

    const base = new T.Mesh(new T.CylinderGeometry(0.0118, 0.0126, 0.0035, 32), woodKnobMat)
    base.rotation.x = Math.PI / 2; base.position.z = 0.0022; kg.add(base)
    const body = new T.Mesh(new T.CylinderGeometry(0.0114, 0.0118, 0.0115, 32), woodKnobMat)
    body.rotation.x = Math.PI / 2; body.position.z = 0.0095; body.castShadow = true; kg.add(body)
    const topLip = new T.Mesh(new T.CylinderGeometry(0.0102, 0.0114, 0.0016, 32), woodKnobMat)
    topLip.rotation.x = Math.PI / 2; topLip.position.z = 0.0158; kg.add(topLip)
  }

  // 3. Lower-left Killswitch / Selector Toggle with Cream Tip (Photos 2, 10, 14)
  {
    const tx = 0.076, ty = -0.238
    const tg = new T.Group()
    tg.position.set(tx, ty, topZ(tx, ty))
    tg.quaternion.copy(topSlopeQuat(tx, ty))
    group.add(tg)

    const washer = new T.Mesh(new T.CylinderGeometry(0.0072, 0.0072, 0.001, 20), agedChromeMat)
    washer.rotation.x = Math.PI / 2; washer.position.z = 0.0006; tg.add(washer)
    const hex = new T.Mesh(new T.CylinderGeometry(0.0056, 0.0056, 0.0026, 6), agedChromeMat)
    hex.rotation.x = Math.PI / 2; hex.position.z = 0.0022; tg.add(hex)

    const lever = new T.Group()
    lever.position.z = 0.0036
    lever.rotation.x = -0.28
    tg.add(lever)
    const stem = new T.Mesh(new T.CylinderGeometry(0.0016, 0.0016, 0.007, 14), agedChromeMat)
    stem.rotation.x = Math.PI / 2; stem.position.z = 0.0035; lever.add(stem)
    const tip = new T.Mesh(new T.CylinderGeometry(0.0028, 0.0022, 0.0105, 16), creamPlastic)
    tip.rotation.x = Math.PI / 2; tip.position.z = 0.0102; lever.add(tip)
    const cap = new T.Mesh(new T.SphereGeometry(0.0028, 14, 12), creamPlastic)
    cap.position.z = 0.0154; lever.add(cap)
  }

  // --------------------------------------------------------------------------
  // G. BACK CAVITY COVERS, OUTPUT JACK PLATE & STRAP PINS
  // --------------------------------------------------------------------------
  const backZ = -BODY_THICK - 0.0001

  // Classic Les Paul rear electronics cover (rounded diamond-shield behind knobs)
  const ctrlShape = new T.Shape()
  ctrlShape.moveTo(-0.040,  0.048)
  ctrlShape.quadraticCurveTo( 0.005,  0.062,  0.048,  0.036)
  ctrlShape.quadraticCurveTo( 0.062, -0.012,  0.038, -0.056)
  ctrlShape.quadraticCurveTo(-0.006, -0.066, -0.048, -0.038)
  ctrlShape.quadraticCurveTo(-0.060,  0.008, -0.040,  0.048)
  const ctrlPlate = new T.Mesh(
    new T.ExtrudeGeometry(ctrlShape, { depth: 0.002, bevelEnabled: true, bevelSize: 0.0004, bevelThickness: 0.0004 }),
    blackPlastic
  )
  ctrlPlate.position.set(0.095, -0.196, backZ - 0.0018)
  group.add(ctrlPlate)
  for (const [sx, sy] of [[0.060, -0.154], [0.138, -0.164], [0.130, -0.246], [0.052, -0.230]]) {
    const sc = new T.Mesh(screwGeo, agedChromeMat)
    sc.position.set(sx, sy, backZ - 0.0024); group.add(sc)
  }

  // Circular rear upper-bout toggle cover
  const togCover = new T.Mesh(new T.CylinderGeometry(0.028, 0.028, 0.002, 28), blackPlastic)
  togCover.rotation.x = Math.PI / 2; togCover.position.set(-0.082, 0.062, backZ - 0.001)
  group.add(togCover)
  for (let k = 0; k < 3; k++) {
    const a = k * (Math.PI * 2 / 3) + 0.4
    const sc = new T.Mesh(screwGeo, agedChromeMat)
    sc.position.set(-0.082 + Math.cos(a) * 0.023, 0.062 + Math.sin(a) * 0.023, backZ - 0.0022)
    group.add(sc)
  }

  // Side Output Jack Plate on lower treble rim (aligned to exact body spline tangent & mid-wall Z)
  {
    const rimCurve = new T.CatmullRomCurve3(LP_OUTLINE_MM.map(([x, y]) => new T.Vector3(x * 0.001, y * 0.001, 0)), true)
    let bestT = 0, bestD = Infinity
    for (let k = 0; k < 400; k++) {
      const t = k / 400
      const p = rimCurve.getPoint(t)
      const d = Math.hypot(p.x - 0.156, p.y + 0.244)
      if (d < bestD) { bestD = d; bestT = t }
    }
    const jp = rimCurve.getPoint(bestT)
    const jt = rimCurve.getTangent(bestT)
    let jnx = jt.y, jny = -jt.x
    if (jnx < 0) { jnx = -jnx; jny = -jny }
    const nLen = Math.hypot(jnx, jny)
    jnx /= nLen; jny /= nLen

    const jackGroup = new T.Group()
    const rimMidZ = (topZ(jp.x, jp.y) - BODY_THICK) * 0.5
    jackGroup.position.set(jp.x + jnx * 0.0025, jp.y + jny * 0.0025, rimMidZ)
    jackGroup.rotation.set(Math.PI / 2, 0, Math.atan2(jnx, -jny), 'ZXY')
    group.add(jackGroup)

    const jPlate = new T.Mesh(new RoundedBoxGeometry(0.026, 0.026, 0.0018, 2, 0.0009), agedChromeMat)
    jackGroup.add(jPlate)
    for (const sx of [-0.0095, 0.0095]) {
      for (const sy of [-0.0095, 0.0095]) {
        const sc = new T.Mesh(screwGeo, agedChromeMat)
        sc.position.set(sx, sy, 0.0011); jackGroup.add(sc)
      }
    }
    const jWasher = new T.Mesh(new T.CylinderGeometry(0.0074, 0.0074, 0.0012, 20), agedChromeMat)
    jWasher.rotation.x = Math.PI / 2; jWasher.position.z = 0.0012; jackGroup.add(jWasher)
    const jHex = new T.Mesh(new T.CylinderGeometry(0.0062, 0.0062, 0.0032, 6), agedChromeMat)
    jHex.rotation.x = Math.PI / 2; jHex.position.z = 0.0024; jackGroup.add(jHex)
    const jHole = new T.Mesh(new T.CylinderGeometry(0.0033, 0.0033, 0.0040, 14), darkRecessMat)
    jHole.rotation.x = Math.PI / 2; jHole.position.z = 0.0026; jackGroup.add(jHole)
  }

  // Aged-Chrome Strap Buttons
  for (const [px, py, rotZ] of [[-0.088, 0.120, 0.35], [0, -0.317, Math.PI]]) {
    const pin = new T.Group()
    pin.position.set(px, py, -BODY_THICK * 0.56)
    pin.rotation.z = rotZ
    group.add(pin)
    const stem = new T.Mesh(new T.CylinderGeometry(0.0036, 0.0048, 0.0085, 16), agedChromeMat)
    stem.position.y = 0.004; pin.add(stem)
    const cap = new T.Mesh(new T.CylinderGeometry(0.0064, 0.0042, 0.0035, 18), agedChromeMat)
    cap.position.y = 0.009; pin.add(cap)
  }

  // --------------------------------------------------------------------------
  // H. 6 GRADUATED STEEL STRINGS (STOPBAR -> TUNE-O-MATIC -> NUT -> 3+3 GROVERS)
  // --------------------------------------------------------------------------
  const stringRadii = [0.00066, 0.00053, 0.00042, 0.00032, 0.00024, 0.00018]
  for (let i = 0; i < 6; i++) {
    const xBridge = (i - 2.5) * saddleSpacing
    const xNut = (i - 2.5) * nutSpacing
    const r = stringRadii[i]
    const sMat = i < 3 ? woundStringMat : plainStringMat

    const pTail = new T.Vector3(xBridge, TAIL_Y, tailZ + 0.0112)
    const pSaddle = new T.Vector3(xBridge, BRIDGE_Y + xBridge * 0.032, tomZ + 0.0158)
    const pNut = new T.Vector3(xNut, NUT_Y + 0.0022, fbSurfaceZ(xNut) + 0.0024)
    const pPost = tunerPostWorld[i]

    for (const [a, b] of [[pTail, pSaddle], [pSaddle, pNut], [pNut, pPost]]) {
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
