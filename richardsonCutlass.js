import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { carvedBody, armPlane } from './carvedBody.js'
import { inlineTuners } from './headstocks.js'
import { bobbinGeometry } from './pickups.js'
import { stringAction } from './stringAction.js'
import {
  heightCanvasToNormalTexture,
  getLacquerMicroMaps,
  getKnurledMetalNormalMap,
  applyFlamedChatoyanceShader,
  createMetalMaterial,
  createPlasticMaterial,
  createContactShadow,
  mulberry32
} from './materials.js'

// ============================================================================
// ERNIE BALL MUSIC MAN JASON RICHARDSON SIGNATURE CUTLASS 6 — MAJORA PURPLE
// Modeled directly from reference photos (full case, body/pickup macro, stand):
// - 648mm (25.5") scale, 43mm nut, 381mm (15") radius, 24 stainless frets
// - Sculpted Cutlass double-cutaway with deep Richardson lower-horn bevel,
//   gloss Majora Purple Buckeye Burl top, natural blonde wood perimeter seam,
//   dark plum-black contoured back & 5-bolt sculpted heel
// - Roasted Figured Flamed Maple neck, fretboard (centered pearloid dots,
//   double at 12 & 24, gold spoke-wheel truss adjuster) & 4+2 headstock with
//   "ERNIE BALL MUSIC MAN / Cutlass" script & gold locking Schaller tuners
// - Direct-mount custom Music Man white-bobbin humbuckers with black ears
//   and polished gold polepieces + gold micro-dot accents
// - Polished gold Music Man Modern floating tremolo (engraved shroud + long
//   push-in gold arm), gold 3-way toggle, 2 knurled gold push/push dome knobs
// ============================================================================

const SCALE = 0.648
const BRIDGE_Y = -0.154
const NUT_Y = BRIDGE_Y + SCALE // +0.494
const BODY_THICK = 0.0445
const NUT_W = 0.043
const FB_END_W = 0.0575
const FB_RADIUS = 0.381        // 15" Music Man Richardson fretboard radius
const FB_BASE_Z = 0.0056
const FB_CROWN = 0.0020

function fretY(n) {
  return NUT_Y - SCALE * (1 - Math.pow(2, -n / 12))
}
const FB_END_Y = fretY(24) - 0.0065 // ~ +0.001

function neckWidthAtY(y) {
  const t = T.MathUtils.clamp((NUT_Y - y) / (NUT_Y - FB_END_Y), 0, 1)
  return T.MathUtils.lerp(NUT_W, FB_END_W, t)
}

function fbSurfaceZ(x) {
  const drop = FB_RADIUS - Math.sqrt(Math.max(0.0001, FB_RADIUS * FB_RADIUS - x * x))
  return FB_BASE_Z + FB_CROWN - drop
}

// Jason Richardson Cutlass 6 double-cutaway flat-face outline (mm, +7mm edge roll)
const CUTLASS_OUTLINE_MM = [
  [-24, 72], [8, 76], [22, 68], [24, 50], [25, 16], [29, -4],
  // Deeply scooped Richardson treble cutaway + sharp slender lower horn!
  [44, -18], [64, -16], [82, 4], [96, 36], [105, 62], [111, 66],
  [116, 58], [118, 30], [108, -14],
  [102, -46], [110, -78], [132, -124], [148, -168], [149, -206],
  [136, -240], [110, -267], [74, -284], [32, -293],
  [-8, -295], [-52, -289], [-92, -276], [-126, -254], [-146, -222],
  [-154, -184], [-148, -144], [-128, -98], [-108, -54],
  [-102, -18], [-106, 16], [-120, 68], [-131, 114], [-130, 142],
  [-120, 156], [-110, 156], [-104, 144], [-98, 116],
  [-88, 92], [-72, 75], [-52, 68], [-38, 69]
]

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

// ============================================================================
// 1. PROCEDURAL PBR TEXTURES (MAJORA PURPLE BUCKEYE BURL & ROASTED FLAMED MAPLE)
// ============================================================================

function makeValueNoise(seed, grid = 32) {
  const rand = mulberry32(seed)
  const arr = new Float32Array(grid * grid)
  for (let i = 0; i < arr.length; i++) arr[i] = rand()
  const sample = (x, y) => {
    const gx = ((x % grid) + grid) % grid
    const gy = ((y % grid) + grid) % grid
    const x0 = Math.floor(gx), y0 = Math.floor(gy)
    const x1 = (x0 + 1) % grid, y1 = (y0 + 1) % grid
    const fx = gx - x0, fy = gy - y0
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy)
    const a = arr[y0 * grid + x0], b = arr[y0 * grid + x1]
    const c = arr[y1 * grid + x0], d = arr[y1 * grid + x1]
    return (a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + d * ux) * uy
  }
  return (u, v, oct = 4) => {
    let sum = 0, amp = 0.5, freq = 1, norm = 0
    for (let o = 0; o < oct; o++) {
      sum += sample(u * grid * freq, v * grid * freq) * amp
      norm += amp; amp *= 0.5; freq *= 2
    }
    return sum / norm
  }
}

// High-Detail Swirling Majora Purple Buckeye Burl Top (matches Photos 11, 12, 13!)
function createMajoraPurpleBurlTextures() {
  const w = 1024, h = 1024
  const dCanvas = document.createElement('canvas')
  dCanvas.width = w; dCanvas.height = h
  const ctx = dCanvas.getContext('2d')

  const hCanvas = document.createElement('canvas')
  hCanvas.width = w; hCanvas.height = h
  const hCtx = hCanvas.getContext('2d')

  const fbmA = makeValueNoise(51011, 12)
  const fbmB = makeValueNoise(88241, 16)
  const fbmC = makeValueNoise(33907, 24)
  const rand = mulberry32(6162022)

  // Generate organic burl eye cluster centers across the body
  const clusters = []
  for (let i = 0; i < 38; i++) {
    clusters.push({
      u: 0.08 + rand() * 0.84,
      v: 0.08 + rand() * 0.84,
      r: 0.045 + rand() * 0.095,
      warm: rand() < 0.48
    })
  }

  const img = ctx.createImageData(w, h)
  const hImg = hCtx.createImageData(w, h)
  const dst = img.data, hDst = hImg.data

  for (let y = 0; y < h; y++) {
    const v = y / h
    for (let x = 0; x < w; x++) {
      const u = x / w

      // Double domain-warped FBM for liquid swirling buckeye burl grain!
      const wx1 = fbmA(u * 1.4, v * 1.4, 4) - 0.5
      const wy1 = fbmB(u * 1.4 + 0.31, v * 1.4 + 0.17, 4) - 0.5
      const wu = u + wx1 * 0.24
      const wv = v + wy1 * 0.24

      const wx2 = fbmB(wu * 2.6, wv * 2.6, 4) - 0.5
      const wy2 = fbmC(wu * 2.6 + 0.19, wv * 2.6 + 0.43, 4) - 0.5
      const swirl = fbmA(wu * 2.8 + wx2 * 0.22, wv * 2.8 + wy2 * 0.22, 5)
      const fine = fbmC(wu * 6.5 + wy2 * 0.12, wv * 6.5 - wx2 * 0.12, 3)

      // Concentric cellular burl ripples + dark resin/spalt fissures
      const ringVal = Math.sin(swirl * 22.0 + fine * 5.0) * 0.5 + 0.5
      const fissure = T.MathUtils.smoothstep(Math.abs(swirl - 0.47), 0.0, 0.055)
      const warmField = fbmB(u * 1.2 + wx1 * 0.18, v * 1.3 + wy1 * 0.18, 3)

      // Edge-burst radial distance (electric royal purple along outer edges & horns!)
      const edgeDist = Math.hypot((u - 0.50) * 1.95, (v - 0.52) * 1.85)
      const edgeBurst = T.MathUtils.smoothstep(edgeDist, 0.52, 0.98)

      // Palette mixing matching Photo 12:
      // 1) Deep inky plum-black voids
      // 2) Luminous lavender-orchid / royal violet burl ridges
      // 3) Dusty rose-copper / burnt-umber warm burl heartwood pockets
      const isWarm = T.MathUtils.smoothstep(warmField, 0.44, 0.68) * (1 - edgeBurst * 0.72)

      // Base orchid-violet burl color
      let r = T.MathUtils.lerp(42, 168, ringVal * 0.65 + fine * 0.35)
      let g = T.MathUtils.lerp(18, 92, ringVal * 0.55 + fine * 0.35)
      let b = T.MathUtils.lerp(66, 178, ringVal * 0.72 + fine * 0.28)

      // Blend warm rose-copper / smoky chestnut buckeye wood pockets (lower & mid body!)
      const wr = T.MathUtils.lerp(62, 164, ringVal * 0.7 + fine * 0.3)
      const wg = T.MathUtils.lerp(30, 96, ringVal * 0.6 + fine * 0.3)
      const wb = T.MathUtils.lerp(36, 98, ringVal * 0.55 + fine * 0.3)
      r = T.MathUtils.lerp(r, wr, isWarm * 0.72)
      g = T.MathUtils.lerp(g, wg, isWarm * 0.72)
      b = T.MathUtils.lerp(b, wb, isWarm * 0.72)

      // Apply electric deep violet-purple perimeter burst
      const br = T.MathUtils.lerp(86, 22, T.MathUtils.smoothstep(edgeDist, 0.72, 1.05))
      const bg = T.MathUtils.lerp(24, 8, T.MathUtils.smoothstep(edgeDist, 0.72, 1.05))
      const bb = T.MathUtils.lerp(136, 36, T.MathUtils.smoothstep(edgeDist, 0.72, 1.05))
      r = T.MathUtils.lerp(r, br, edgeBurst * 0.78)
      g = T.MathUtils.lerp(g, bg, edgeBurst * 0.78)
      b = T.MathUtils.lerp(b, bb, edgeBurst * 0.78)

      // Carve organic dark ink-violet burl fissures
      const darkScale = 0.22 + 0.78 * fissure
      r *= darkScale; g *= darkScale; b *= darkScale

      const idx = (y * w + x) * 4
      dst[idx] = Math.max(0, Math.min(255, Math.round(r)))
      dst[idx + 1] = Math.max(0, Math.min(255, Math.round(g)))
      dst[idx + 2] = Math.max(0, Math.min(255, Math.round(b)))
      dst[idx + 3] = 255

      const hv = Math.round(128 + (ringVal - 0.5) * 32 * fissure)
      hDst[idx] = hDst[idx + 1] = hDst[idx + 2] = hv
      hDst[idx + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  hCtx.putImageData(hImg, 0, 0)

  // Paint clustered organic Buckeye Burl pin-eyes (pale concentric rings with dark pin cores!)
  for (const cl of clusters) {
    const eyes = 4 + Math.floor(rand() * 8)
    for (let e = 0; e < eyes; e++) {
      const a = rand() * Math.PI * 2
      const dist = Math.sqrt(rand()) * cl.r
      const cx = (cl.u + Math.cos(a) * dist) * w
      const cy = (cl.v + Math.sin(a) * dist) * h
      const er = 3.5 + rand() * 8.5

      const grad = ctx.createRadialGradient(cx, cy, 0.5, cx, cy, er)
      grad.addColorStop(0.00, 'rgba(14, 6, 18, 0.88)')
      grad.addColorStop(0.32, cl.warm ? 'rgba(176, 112, 108, 0.55)' : 'rgba(192, 134, 210, 0.55)')
      grad.addColorStop(0.68, 'rgba(34, 14, 44, 0.36)')
      grad.addColorStop(1.00, 'rgba(34, 14, 44, 0.0)')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.ellipse(cx, cy, er, er * (0.65 + rand() * 0.55), rand() * Math.PI, 0, Math.PI * 2)
      ctx.fill()

      hCtx.fillStyle = 'rgba(72, 72, 72, 0.35)'
      hCtx.beginPath()
      hCtx.arc(cx, cy, er * 0.45, 0, Math.PI * 2)
      hCtx.fill()
    }
  }

  const map = new T.CanvasTexture(dCanvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const normalMap = heightCanvasToNormalTexture(hCanvas, 0.9, false)
  return { map, normalMap }
}

// Roasted Figured Flamed Maple Texture (caramelized amber-brown tiger-flame, Photos 11 & 13!)
function createRoastedFlamedMapleTextures() {
  const w = 512, h = 1024
  const dCanvas = document.createElement('canvas')
  dCanvas.width = w; dCanvas.height = h
  const ctx = dCanvas.getContext('2d')

  const hCanvas = document.createElement('canvas')
  hCanvas.width = w; hCanvas.height = h
  const hCtx = hCanvas.getContext('2d')

  const rand = mulberry32(42117)

  ctx.fillStyle = '#8b5a36'
  ctx.fillRect(0, 0, w, h)
  hCtx.fillStyle = '#808080'
  hCtx.fillRect(0, 0, w, h)

  // Prominent roasted horizontal tiger-flame curls
  for (let y = 0; y < h; y += 2) {
    const wave = Math.sin(y * 0.14) * 0.55 + Math.sin(y * 0.29 + 1.2) * 0.30 + Math.cos(y * 0.06) * 0.15
    const bend = Math.sin(y * 0.024) * 14
    ctx.strokeStyle = wave > 0
      ? `rgba(218, 162, 106, ${wave * 0.36})`
      : `rgba(48, 24, 10, ${-wave * 0.42})`
    ctx.lineWidth = 2.8
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.quadraticCurveTo(w * 0.5, y + bend, w, y + 6)
    ctx.stroke()

    const hv = Math.round(128 + wave * 24)
    hCtx.strokeStyle = `rgb(${hv},${hv},${hv})`
    hCtx.lineWidth = 2.4
    hCtx.stroke()
  }

  // Fine longitudinal maple grain streaks
  for (let i = 0; i < 280; i++) {
    const x = rand() * w
    ctx.strokeStyle = rand() > 0.45
      ? `rgba(54, 28, 12, ${0.07 + rand() * 0.12})`
      : `rgba(232, 184, 130, ${0.05 + rand() * 0.09})`
    ctx.lineWidth = 0.7 + rand() * 1.6
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + (rand() - 0.5) * 12, h * 0.35, x + (rand() - 0.5) * 12, h * 0.7, x, h)
    ctx.stroke()
  }

  const map = new T.CanvasTexture(dCanvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  const normalMap = heightCanvasToNormalTexture(hCanvas, 0.9, true)
  return { map, normalMap }
}

function makeDecal(w, h, draw) {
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
// 2. BUILD MUSIC MAN JASON RICHARDSON CUTLASS 6 (MAJORA PURPLE)
// ============================================================================

export function buildRichardsonCutlass() {
  const group = new T.Group()
  group.rotation.set(0.04, -0.18, 0)
  group.position.y = -0.055

  const burlTex = createMajoraPurpleBurlTextures()
  const roastedTex = createRoastedFlamedMapleTextures()
  const lacquerMicro = getLacquerMicroMaps()
  const knurlNorm = getKnurledMetalNormalMap()

  // Mirror-gloss Majora Purple Buckeye Burl top
  const burlTopMat = new T.MeshPhysicalMaterial({
    map: burlTex.map,
    normalMap: burlTex.normalMap,
    normalScale: new T.Vector2(0.18, 0.18),
    roughness: 0.12,
    roughnessMap: lacquerMicro.roughnessMap,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.036,
    clearcoatNormalMap: lacquerMicro.normalMap,
    clearcoatNormalScale: new T.Vector2(0.12, 0.12),
    ior: 1.52,
    reflectivity: 0.94
  })

  // Crisp natural blonde wood perimeter edge strip visible around top rim (Photos 11 & 12!)
  const naturalEdgeMat = new T.MeshPhysicalMaterial({
    color: 0xe2c394,
    roughness: 0.24,
    clearcoat: 0.85,
    clearcoatRoughness: 0.09
  })

  // Dark translucent plum-black gloss/satin alder back & sides
  const darkPlumBackMat = new T.MeshPhysicalMaterial({
    color: 0x1b0e20,
    roughness: 0.22,
    roughnessMap: lacquerMicro.roughnessMap,
    metalness: 0.05,
    clearcoat: 0.88,
    clearcoatRoughness: 0.08
  })

  // Roasted Figured Flamed Maple neck, fretboard & headstock (with real chatoyance!)
  const roastedMapleMat = applyFlamedChatoyanceShader(
    new T.MeshPhysicalMaterial({
      map: roastedTex.map,
      normalMap: roastedTex.normalMap,
      normalScale: new T.Vector2(0.32, 0.32),
      roughness: 0.42,
      metalness: 0.0,
      clearcoat: 0.22,
      clearcoatRoughness: 0.32
    }),
    0.16
  )

  const goldMat = createMetalMaterial('gold')
  const knurledGoldMat = goldMat.clone()
  knurledGoldMat.normalMap = knurlNorm
  knurledGoldMat.normalScale = new T.Vector2(0.85, 0.85)
  const chromeMat = createMetalMaterial('chrome')
  const whiteBobbinMat = createPlasticMaterial(0xf4f5f8, false)
  const blackPlastic = createPlasticMaterial(0x14151a, true)
  const darkRecessMat = new T.MeshStandardMaterial({ color: 0x07070a, roughness: 0.90 })
  const pearlMat = new T.MeshPhysicalMaterial({
    color: 0xf0eee4,
    roughness: 0.20,
    clearcoat: 0.85,
    iridescence: 0.35
  })
  const woundStringMat = new T.MeshStandardMaterial({ color: 0xcbd0d8, metalness: 0.92, roughness: 0.30 })
  const plainStringMat = new T.MeshStandardMaterial({ color: 0xedf2f8, metalness: 0.98, roughness: 0.14 })

  const screwGeo = new T.CylinderGeometry(0.00145, 0.00145, 0.0009, 12)
  screwGeo.rotateX(Math.PI / 2)

  // --------------------------------------------------------------------------
  // A. SCULPTED CUTLASS BODY (MAJORA PURPLE BURL + NATURAL EDGE + DARK PLUM BACK)
  // --------------------------------------------------------------------------
  const bodyGeo = carvedBody(CUTLASS_OUTLINE_MM, {
    thickness: BODY_THICK,
    radius: 0.0068,
    backRadius: 0.009,
    cap: 0.0044,
    drop(x, y) {
      // Smooth sculpted forearm contour on lower bass bout
      const d = 0.168 - Math.hypot(x + 0.205, y + 0.285)
      return armPlane(d, 0.010, 0.17)
    },
    lift(x, y) {
      // Ergonomic rear belly cut
      const d = 1 - Math.hypot((x + 0.178) / 0.132, (y + 0.072) / 0.142)
      return 0.016 * T.MathUtils.smoothstep(d, 0, 0.78)
    }
  })
  const bodyMesh = new T.Mesh(bodyGeo, [burlTopMat, naturalEdgeMat, darkPlumBackMat])
  bodyMesh.castShadow = true
  bodyMesh.receiveShadow = true
  group.add(bodyMesh)

  // --------------------------------------------------------------------------
  // B. ROASTED FLAMED MAPLE NECK & 24-FRET BOARD (CENTERED WHITE DOTS, SPOKE WHEEL)
  // --------------------------------------------------------------------------
  {
    const segY = 36, segU = 20
    const positions = [], uvs = [], indices = []
    for (let j = 0; j <= segY; j++) {
      const ty = j / segY
      const y = T.MathUtils.lerp(0.012, NUT_Y + 0.006, ty)
      const halfW = neckWidthAtY(y) * 0.5
      const heel = 1 - T.MathUtils.smoothstep(y, 0.042, 0.112)
      const depth = T.MathUtils.lerp(0.0165, 0.0145, ty) + heel * 0.018
      for (let i = 0; i <= segU; i++) {
        const u = i / segU, theta = Math.PI * u
        positions.push(-Math.cos(theta) * halfW, y, -Math.pow(Math.sin(theta), 0.76) * depth)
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
    const neckMesh = new T.Mesh(neckGeo, roastedMapleMat)
    neckMesh.castShadow = true
    group.add(neckMesh)
  }

  // 15"-Radius Roasted Flamed Maple Fretboard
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
      fbUV.push(u, ty * 2.4)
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
  const fbMesh = new T.Mesh(fbGeo, roastedMapleMat)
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
    fbGroup.add(new T.Mesh(sGeo, roastedMapleMat))
  }
  const fbCap = new T.Mesh(new T.BoxGeometry(FB_END_W, 0.0022, FB_BASE_Z + 0.0014), roastedMapleMat)
  fbCap.position.set(0, FB_END_Y, (FB_BASE_Z + 0.0014) * 0.5)
  fbGroup.add(fbCap)

  // Music Man Gold Spoke-Wheel Truss Rod Adjuster right at the heel end of the 24th fret (Photo 12!)
  const wheel = new T.Mesh(new T.CylinderGeometry(0.0052, 0.0052, 0.0044, 20), goldMat)
  wheel.rotation.x = Math.PI / 2
  wheel.position.set(0, FB_END_Y - 0.0038, 0.0026)
  group.add(wheel)
  const wheelHole = new T.Mesh(new T.CylinderGeometry(0.0021, 0.0021, 0.0005, 14), darkRecessMat)
  wheelHole.rotation.x = Math.PI / 2
  wheelHole.position.set(0, FB_END_Y - 0.0038, 0.0049)
  group.add(wheelHole)

  // 24 Stainless Frets + Centered White/Pearloid Dot Inlays (double at 12 & 24, Photos 11 & 13!)
  const dotGeo = new T.CylinderGeometry(0.0027, 0.0027, 0.00045, 20)
  dotGeo.rotateX(Math.PI / 2)
  const sdGeo = new T.CylinderGeometry(0.0010, 0.0010, 0.0006, 12)
  sdGeo.rotateZ(Math.PI / 2)

  for (let n = 1; n <= 24; n++) {
    const fy = fretY(n)
    const halfW = neckWidthAtY(fy) * 0.5 - 0.0005
    const pts = []
    for (let k = 0; k <= 12; k++) {
      const x = T.MathUtils.lerp(-halfW, halfW, k / 12)
      pts.push(new T.Vector3(x, fy, fbSurfaceZ(x) + 0.0006))
    }
    fbGroup.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 12, 0.00086, 8, false), chromeMat))

    if ([3, 5, 7, 9, 12, 15, 17, 19, 21, 24].includes(n)) {
      const yMid = (fretY(n - 1) + fy) * 0.5
      const xs = n % 12 === 0 ? [-0.0115, 0.0115] : [0]
      for (const dx of xs) {
        const dot = new T.Mesh(dotGeo, pearlMat)
        dot.position.set(dx, yMid, fbSurfaceZ(dx) + 0.00008)
        fbGroup.add(dot)
      }
      const xEdge = -neckWidthAtY(yMid) * 0.5 - 0.0002
      for (const dy of n % 12 === 0 ? [-0.0026, 0.0026] : [0]) {
        const sd = new T.Mesh(sdGeo, pearlMat)
        sd.position.set(xEdge, yMid + dy, FB_BASE_Z * 0.58)
        fbGroup.add(sd)
      }
    }
  }

  // 43mm Black Compensated Music Man Nut
  const nutMesh = new T.Mesh(new RoundedBoxGeometry(NUT_W + 0.0005, 0.0042, 0.0064, 2, 0.0006), blackPlastic)
  nutMesh.position.set(0, NUT_Y + 0.002, FB_BASE_Z + 0.0023)
  fbGroup.add(nutMesh)

  // --------------------------------------------------------------------------
  // C. ICONIC MUSIC MAN 4+2 ROASTED FLAMED MAPLE HEADSTOCK + GOLD LOCKING TUNERS
  // --------------------------------------------------------------------------
  const head = new T.Group()
  head.position.set(0, NUT_Y + 0.003, -0.002)
  group.add(head)

  // Compact asymmetric 4+2 Music Man Cutlass headstock profile (mm)
  const headProfile = [
    [-21, 0], [-23, 8], [-31, 16], [-37, 23], [-36, 33],
    [-12, 114], [-6, 128], [3, 137], [15, 139], [25, 135],
    [31, 126], [31, 113], [24, 106], [21, 96], [23, 82],
    [32, 54], [35, 38], [29, 28], [22, 16], [21, 0]
  ]
  const headMesh = new T.Mesh(silhouette(headProfile, 15, 0.7), roastedMapleMat)
  headMesh.castShadow = true; headMesh.receiveShadow = true
  head.add(headMesh)

  // Smooth transition scoop at nut back
  const nutShelf = new T.Mesh(new RoundedBoxGeometry(0.043, 0.007, 0.009, 2, 0.0015), roastedMapleMat)
  nutShelf.position.set(0, 0.0015, 0.0042)
  head.add(nutShelf)

  // 4 bass + 2 treble polished gold Schaller M6-IND locking tuners!
  const commonTuner = { locking: true, metal: goldMat, wound: woundStringMat, plain: plainStringMat }
  const posts = [
    ...inlineTuners(head, { ...commonTuner, count: 4, start: [-23.0, 34], step: [7.2, 23.0] }),
    ...inlineTuners(head, { ...commonTuner, count: 2, start: [21.5, 48], step: [-6.8, 24.0], reverse: true, wound: plainStringMat })
  ]

  // Cream/gold "ERNIE BALL MUSIC MAN" + cursive "Cutlass" crest logo (Photo 13!)
  const headLogoTex = makeDecal(512, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#f3e5c4'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    // Cursive "Cutlass" script on rounded upper tip
    ctx.save()
    ctx.translate(w * 0.62, h * 0.145)
    ctx.rotate(-0.24)
    ctx.font = 'italic 700 66px "Snell Roundhand", "Brush Script MT", Georgia, serif'
    ctx.fillText('Cutlass', 0, 0)
    ctx.restore()
    // Vertical "ERNIE BALL / MUSIC MAN" along center spine
    ctx.save()
    ctx.translate(w * 0.50, h * 0.62)
    ctx.rotate(-Math.PI / 2)
    ctx.font = '900 44px Arial, sans-serif'
    ctx.fillText('MUSIC MAN', 0, 10)
    ctx.font = '700 24px Georgia, serif'
    ctx.fillText('ERNIE BALL', -44, -22)
    ctx.restore()
  })
  const headLogo = new T.Mesh(
    new T.PlaneGeometry(0.048, 0.120),
    new T.MeshBasicMaterial({ map: headLogoTex, transparent: true, alphaTest: 0.05, depthWrite: false })
  )
  headLogo.position.set(0.001, 0.072, 0.0005)
  head.add(headLogo)

  // --------------------------------------------------------------------------
  // D. STRING ACTION + WHITE/GOLD CUSTOM MUSIC MAN HUMBUCKERS + GOLD MODERN TREMOLO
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

  // Direct-Mount White Bobbin Humbuckers with Black Ears & Polished Gold Poles + Micro-Dot Accents (Photo 12!)
  const bobGeo = bobbinGeometry(0.0685, 0.0178, 0.0104)
  for (const [py, gap] of [[-0.029, 0.0024], [-0.105, 0.0020]]) {
    const hb = new T.Group()
    hb.position.set(0, py, 0)
    group.add(hb)

    const topHeight = action.pickupTop(py, 0.0185, 0, gap)

    // Routed cavity & black metal baseplate ears peeking out on each side
    const cav = new T.Mesh(new RoundedBoxGeometry(0.074, 0.039, 0.0024, 2, 0.007), darkRecessMat)
    cav.position.z = 0.0002; hb.add(cav)
    const ears = new T.Mesh(new RoundedBoxGeometry(0.084, 0.014, 0.0022, 2, 0.005), blackPlastic)
    ears.position.z = 0.0010; hb.add(ears)
    for (const ex of [-0.0385, 0.0385]) {
      const mScrew = new T.Mesh(screwGeo, goldMat)
      mScrew.position.set(ex, 0, 0.0024); hb.add(mScrew)
    }

    // Two bright white rounded bobbins
    for (const dy of [-0.0092, 0.0092]) {
      const bob = new T.Mesh(bobGeo, whiteBobbinMat)
      bob.position.set(0, dy, topHeight - 0.0052)
      bob.castShadow = true; bob.receiveShadow = true
      hb.add(bob)

      // 6 polished gold poles + tiny Richardson HT gold accent dots between poles (Photo 12!)
      for (let i = 0; i < 6; i++) {
        const px = (i - 2.5) * 0.0101
        const pole = new T.Mesh(new T.CylinderGeometry(0.00255, 0.00255, 0.0012, 18), goldMat)
        pole.rotation.x = Math.PI / 2
        pole.position.set(px, dy, topHeight + 0.0002)
        hb.add(pole)

        if (i < 5) {
          const micro = new T.Mesh(new T.CylinderGeometry(0.00095, 0.00095, 0.0006, 12), goldMat)
          micro.rotation.x = Math.PI / 2
          micro.position.set(px + 0.00505, dy, topHeight + 0.0001)
          hb.add(micro)
        }
      }
    }
  }

  // Polished Gold Music Man Modern Floating Tremolo (engraved shroud + 6 gold saddles + long gold arm!)
  const tremGroup = new T.Group()
  tremGroup.position.set(0.004, BRIDGE_Y, 0)
  group.add(tremGroup)

  const tremAO = createContactShadow(0.118, 0.072, 0.58)
  tremAO.position.set(0, -0.010, 0.0002); tremGroup.add(tremAO)

  // Recessed black tremolo rout
  const rout = new T.Mesh(new RoundedBoxGeometry(0.092, 0.056, 0.002, 2, 0.008), darkRecessMat)
  rout.position.set(0, -0.008, 0.0004); tremGroup.add(rout)

  // Polished gold main baseplate
  const basePlate = new T.Mesh(new RoundedBoxGeometry(0.086, 0.048, 0.0052, 3, 0.0045), goldMat)
  basePlate.position.set(0, -0.009, 0.0038)
  basePlate.castShadow = true; basePlate.receiveShadow = true
  tremGroup.add(basePlate)

  // Signature smooth rounded Music Man gold palm-rest rear shroud!
  const shroudShape = new T.Shape()
  shroudShape.moveTo(-0.042, -0.014)
  shroudShape.lineTo( 0.042, -0.014)
  shroudShape.quadraticCurveTo( 0.043, -0.032,  0.034, -0.036)
  shroudShape.quadraticCurveTo( 0.000, -0.041, -0.034, -0.036)
  shroudShape.quadraticCurveTo(-0.043, -0.032, -0.042, -0.014)
  const shroudGeo = new T.ExtrudeGeometry(shroudShape, {
    depth: 0.0068, bevelEnabled: true, bevelSegments: 4, bevelSize: 0.0022, bevelThickness: 0.0026
  })
  const shroud = new T.Mesh(shroudGeo, goldMat)
  shroud.position.set(0, 0, 0.0045)
  shroud.castShadow = true; shroud.receiveShadow = true
  tremGroup.add(shroud)

  // Two gold pivot posts on front corners
  for (const px of [-0.034, 0.034]) {
    const post = new T.Mesh(new T.CylinderGeometry(0.0045, 0.0045, 0.0026, 22), goldMat)
    post.rotation.x = Math.PI / 2; post.position.set(px, 0.010, 0.0070); tremGroup.add(post)
    const hex = new T.Mesh(new T.CylinderGeometry(0.0020, 0.0020, 0.0005, 6), darkRecessMat)
    hex.rotation.x = Math.PI / 2; hex.position.set(px, 0.010, 0.0084); tremGroup.add(hex)
  }

  // Engraved "Music Man" script on the front gold bridge lip (Photo 12!)
  const mmBridgeTex = makeDecal(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#4e3b14'
    ctx.font = 'italic 700 66px Georgia, serif'
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText('Music Man', w / 2, h / 2)
  })
  const mmBridgeLabel = new T.Mesh(
    new T.PlaneGeometry(0.038, 0.0095),
    new T.MeshBasicMaterial({ map: mmBridgeTex, transparent: true, alphaTest: 0.08, depthWrite: false })
  )
  mmBridgeLabel.position.set(-0.002, 0.0105, 0.0067)
  tremGroup.add(mmBridgeLabel)

  // Long sleek polished gold push-in tremolo arm curving forward across treble side (Photos 11, 12, 13!)
  const armCollar = new T.Mesh(new T.CylinderGeometry(0.0048, 0.0052, 0.0055, 20), goldMat)
  armCollar.rotation.x = Math.PI / 2; armCollar.position.set(0.034, -0.015, 0.0112); tremGroup.add(armCollar)
  const armCurve = new T.CatmullRomCurve3([
    new T.Vector3(0.034, -0.015, 0.013),
    new T.Vector3(0.037, -0.002, 0.028),
    new T.Vector3(0.044,  0.056, 0.033),
    new T.Vector3(0.048,  0.140, 0.035)
  ])
  const tremArm = new T.Mesh(new T.TubeGeometry(armCurve, 28, 0.00235, 14, false), goldMat)
  tremArm.castShadow = true
  tremGroup.add(tremArm)
  const armEnd = new T.Mesh(new T.SphereGeometry(0.00235, 12, 10), goldMat)
  armEnd.position.set(0.048, 0.140, 0.035)
  tremGroup.add(armEnd)

  // 6 Polished Gold Bent-Steel Saddles + 6 Graduated Steel Strings
  action.strings.forEach((s, i) => {
    const saddleH = Math.max(0.0042, s.saddleTop - 0.0062)
    const saddle = new T.Mesh(new RoundedBoxGeometry(0.0096, 0.0175, saddleH, 2, 0.0012), goldMat)
    saddle.position.set(s.xBridge, s.yBridge - 0.0045, 0.0062 + saddleH * 0.5)
    saddle.castShadow = true
    group.add(saddle)

    for (const dx of [-0.0030, 0.0030]) {
      const hs = new T.Mesh(new T.CylinderGeometry(0.00085, 0.00085, 0.0006, 8), darkRecessMat)
      hs.rotation.x = Math.PI / 2
      hs.position.set(s.xBridge + dx, s.yBridge + 0.0015, s.saddleTop + 0.0002)
      group.add(hs)
    }

    const sMat = i < 3 ? woundStringMat : plainStringMat
    const pBack = new T.Vector3(s.xBridge, s.yBridge - 0.011, s.zBridge - 0.0024)
    const pSaddle = new T.Vector3(s.xBridge, s.yBridge, s.zBridge)
    const pNut = new T.Vector3(s.xNut, s.yNut, s.zNut)
    const pPost = posts[i]

    for (const [a, b] of [[pBack, pSaddle], [pSaddle, pNut], [pNut, pPost]]) {
      const dir = new T.Vector3().subVectors(b, a)
      const len = dir.length()
      const sMesh = new T.Mesh(new T.CylinderGeometry(s.radius, s.radius, len, 8, 1), sMat)
      sMesh.position.copy(a).addScaledVector(dir, 0.5)
      sMesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize())
      group.add(sMesh)
    }
  })

  // --------------------------------------------------------------------------
  // E. CONTROLS: GOLD 3-WAY TOGGLE + 2 KNURLED GOLD PUSH/PUSH DOME KNOBS
  // --------------------------------------------------------------------------
  // Gold 3-way toggle switch beside tremolo arm (Photo 12!)
  {
    const tx = 0.068, ty = -0.056
    const tg = new T.Group()
    tg.position.set(tx, ty, 0)
    group.add(tg)

    const washer = new T.Mesh(new T.CylinderGeometry(0.0076, 0.0076, 0.0014, 24), goldMat)
    washer.rotation.x = Math.PI / 2; washer.position.z = 0.0007; tg.add(washer)
    const nut = new T.Mesh(new T.CylinderGeometry(0.0056, 0.0056, 0.0026, 20), knurledGoldMat)
    nut.rotation.x = Math.PI / 2; nut.position.z = 0.0024; tg.add(nut)

    const lever = new T.Group()
    lever.position.z = 0.0034
    lever.rotation.x = 0.28
    lever.rotation.y = -0.18
    tg.add(lever)
    const stem = new T.Mesh(new T.CylinderGeometry(0.0022, 0.0016, 0.0135, 16), goldMat)
    stem.rotation.x = Math.PI / 2; stem.position.z = 0.0068; lever.add(stem)
    const tip = new T.Mesh(new T.SphereGeometry(0.0024, 14, 12), goldMat)
    tip.position.z = 0.0136; lever.add(tip)
  }

  // Two Polished Gold Knurled Metal Dome Knobs (Volume w/ 20dB boost + Tone w/ coil tap, Photo 12!)
  for (const [kx, ky] of [[0.104, -0.118], [0.120, -0.174]]) {
    const kg = new T.Group()
    kg.position.set(kx, ky, 0)
    group.add(kg)

    const kAO = createContactShadow(0.032, 0.032, 0.54)
    kAO.position.z = 0.0003; kg.add(kAO)

    const cyl = new T.Mesh(new T.CylinderGeometry(0.0096, 0.0098, 0.0145, 32), knurledGoldMat)
    cyl.rotation.x = Math.PI / 2; cyl.position.z = 0.0080; cyl.castShadow = true; kg.add(cyl)
    const dome = new T.Mesh(new T.SphereGeometry(0.0096, 28, 14), goldMat)
    dome.scale.z = 0.28
    dome.position.z = 0.0152
    kg.add(dome)
  }

  // --------------------------------------------------------------------------
  // F. BACK HARDWARE (5-BOLT HEEL, TREM COVER, CAVITY, 9V BOOST BOX, GOLD JACK)
  // --------------------------------------------------------------------------
  const backZ = -BODY_THICK

  // Asymmetric 5-bolt Music Man contoured neck plate (polished gold)
  const heelPlate = [[-22, 6], [-23, 66], [-17, 77], [-2, 75], [14, 63], [21, 51], [22, 8]]
  const hpMesh = new T.Mesh(silhouette(heelPlate, 2.2, 0.4), goldMat)
  hpMesh.position.z = backZ
  group.add(hpMesh)
  for (const [bx, by] of [[-17, 70], [-17, 39], [-17, 13], [16, 13], [15, 52]]) {
    const bolt = new T.Mesh(new T.CylinderGeometry(0.0042, 0.0042, 0.001, 18), goldMat)
    bolt.rotation.x = Math.PI / 2; bolt.position.set(bx / 1000, by / 1000, backZ - 0.0024); group.add(bolt)
  }

  // Tremolo spring cover & control cavity cover (matte black)
  const tremCover = new T.Mesh(new RoundedBoxGeometry(0.088, 0.148, 0.002, 2, 0.004), blackPlastic)
  tremCover.position.set(0, -0.126, backZ - 0.0008)
  group.add(tremCover)
  for (const sx of [-0.039, 0.039]) {
    for (const sy of [-0.058, -0.126, -0.194]) {
      const sc = new T.Mesh(screwGeo, goldMat)
      sc.position.set(sx, sy, backZ - 0.0020); group.add(sc)
    }
  }

  const ctrlOutline = [
    [52, -72], [58, -56], [76, -54], [94, -68], [122, -124],
    [134, -172], [124, -206], [102, -214], [84, -184], [68, -126]
  ]
  const ctrlCover = new T.Mesh(silhouette(ctrlOutline, 1.8, 0.3), blackPlastic)
  ctrlCover.position.z = backZ
  group.add(ctrlCover)

  // Recessed 9V active 20dB boost battery box
  const battBox = new T.Mesh(new RoundedBoxGeometry(0.064, 0.030, 0.0028, 2, 0.0015), blackPlastic)
  battBox.position.set(-0.006, -0.226, backZ - 0.0010)
  group.add(battBox)

  // Gold Rim Output Jack (lower treble bout) & Gold Strap Pins
  const jackGroup = new T.Group()
  jackGroup.position.set(0.072, -0.289, -BODY_THICK * 0.5)
  jackGroup.rotation.set(Math.PI / 2, 0, 0.28, 'ZXY')
  group.add(jackGroup)
  const jNut = new T.Mesh(new T.CylinderGeometry(0.0074, 0.0074, 0.0045, 6), goldMat)
  jNut.rotation.x = Math.PI / 2; jackGroup.add(jNut)
  const jHole = new T.Mesh(new T.CylinderGeometry(0.0033, 0.0033, 0.0052, 14), darkRecessMat)
  jHole.rotation.x = Math.PI / 2; jHole.position.z = 0.001; jackGroup.add(jHole)

  for (const [px, py, rotZ] of [[-0.116, 0.163, 0.08], [-0.008, -0.302, Math.PI]]) {
    const pin = new T.Group()
    pin.position.set(px, py, -BODY_THICK * 0.5)
    pin.rotation.z = rotZ
    group.add(pin)
    const stem = new T.Mesh(new T.CylinderGeometry(0.0036, 0.0048, 0.0085, 18), goldMat)
    stem.position.y = 0.004; pin.add(stem)
    const cap = new T.Mesh(new T.CylinderGeometry(0.0062, 0.0040, 0.0038, 20), goldMat)
    cap.position.y = 0.009; pin.add(cap)
  }

  return group
}
