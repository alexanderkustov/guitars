import { partGroup } from '../lib/luthierParts.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { carvedBody } from '../lib/carvedBody.js'
import gibsonMark from '../lib/gibsonMark.js'
import { bobbinGeometry } from '../lib/pickups.js'
import { createScaleMetrics, buildNeckShaft, buildFretboard, addStringSegments } from '../lib/neckBuilder.js'
import { createCanvasTexture, createDecalMesh, addStrapPin, addCavityPlate, createScrewGeometry, sampleBodyRim } from '../lib/hardware.js'
import {
  heightCanvasToNormalTexture,
  getWoodPBR,
  applyFlamedChatoyanceShader,
  createBlackPlasticMaterial,
  createMetalMaterial,
  createPlasticMaterial,
  createContactShadow,
  mulberry32
} from '../lib/materials.js'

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

const TAIL_Y = -0.186
const BODY_THICK = 0.056       // 56mm at carved archtop crown (~44mm at outer rim)
const NUT_W = 0.043
const FB_END_W = 0.057
const FB_BASE_Z = 0.0074
const {
  bridgeY: BRIDGE_Y,
  nutY: NUT_Y,
  fbEndY: FB_END_Y,
  fretY,
  neckWidthAtY,
  fbSurfaceZ
} = createScaleMetrics({
  scale: 0.62865,
  bridgeY: -0.145,
  nutW: NUT_W,
  fbEndW: FB_END_W,
  frets: 22,
  fbEndMargin: 0.006,
  radius: 0.305,
  fbBaseZ: FB_BASE_Z,
  fbCrown: 0.0022
})

// Flat face in mm, allowing for the 2.8 mm roll. The shoulder runs into
// the neck at the 16th fret. Keep the cutaway tangent to the treble heel.
const LP_OUTLINE_MM = [
  [-28, 104], [0, 104], [20, 103], [25, 98],
  [26, 83], [27, 68], [31, 54], [39, 42], [52, 34], [65, 32],
  [78, 34], [89, 41], [97, 51], [102, 56], [107, 56], [111, 52],
  [114, 42], [115, 27], [112, 10], [104, -10], [96, -28], [93, -43],
  [95, -58], [102, -71], [118, -90], [137, -114], [152, -143],
  [161, -175], [162, -205], [156, -237], [143, -266], [124, -290],
  [99, -309], [69, -323], [36, -331], [0, -333],
  [-36, -331], [-69, -323], [-99, -309], [-124, -290], [-143, -266],
  [-156, -237], [-162, -205], [-161, -175], [-152, -143], [-137, -114],
  [-118, -90], [-102, -71], [-95, -58], [-93, -43], [-96, -28],
  [-104, -10], [-112, 10], [-115, 28], [-113, 46], [-106, 63],
  [-95, 77], [-80, 89], [-63, 97], [-45, 102]
]

const SWITCH_X = -0.076
const SWITCH_Y = 0.046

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

// Mirror one half of the open book. Coordinates are in mm along the
// angled headstock face, starting at the back of the nut.
function openBookHead() {
  const side = new T.Path()
  side.moveTo(21.5, 0)
  side.bezierCurveTo(21.5, 14, 24, 23, 33.3, 30.7)
  side.quadraticCurveTo(34.2, 31.4, 34.1, 32.6)
  side.bezierCurveTo(32.6, 72, 33.5, 113, 38.5, 152.5)
  side.quadraticCurveTo(38.7, 154, 37.3, 153.8)
  side.bezierCurveTo(24.4, 151.9, 17.6, 157.1, 9, 159.8)
  side.bezierCurveTo(5.3, 161, 2.4, 160.5, 0, 158.2)
  const half = side.getPoints(12).map(p => p.multiplyScalar(0.001))
  const other = half.slice(0, -1).reverse().map(p => new T.Vector2(-p.x, p.y))
  return new T.Shape([...half, ...other])
}

// Local +X points away from the shaft. The small scallop on the inboard
// edge meets the collar and the rolled outer edge catches the softbox.
function groverButton() {
  const shape = new T.Shape()
  shape.moveTo(-0.004, 0)
  shape.bezierCurveTo(-0.004, 0.004, -0.0068, 0.009, -0.0018, 0.009)
  shape.bezierCurveTo(0.0027, 0.009, 0.006, 0.0045, 0.006, 0)
  shape.bezierCurveTo(0.006, -0.0045, 0.0027, -0.009, -0.0018, -0.009)
  shape.bezierCurveTo(-0.0068, -0.009, -0.004, -0.004, -0.004, 0)
  return new T.ExtrudeGeometry(shape, {
    depth: 0.003, bevelSize: 0.0017, bevelThickness: 0.002, bevelSegments: 4, curveSegments: 8
  }).translate(0, 0, -0.0015)
}

function drawHeadstock(ctx, w, h) {
  // Use physical coordinates on the veneer so no lettering relies on
  // platform-specific script fonts.
  ctx.scale(w / 50, h / 124)
  ctx.fillStyle = ctx.strokeStyle = '#d1cec4'
  ctx.save()
  ctx.translate(5.5, 2)
  ctx.scale(39 / 298.24, 20 / 187.68)
  ctx.fill(new Path2D(gibsonMark))
  ctx.restore()

  // Nut-to-crown Les Paul signature.
  ctx.translate(27, 94)
  ctx.rotate(-Math.PI / 2)
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.lineWidth = 0.46
  ctx.stroke(new Path2D(
    'M1 -3 C9 -6 15 -13 10 -12 C5 -11 5 1 0 1 C-2 1 0 -3 5 -2 Q8 -1 11 -2 ' +
    'C16 -4 14 -7 11 -3 C8 2 15 0 18 -5 C15 -3 21 0 15 0 ' +
    'M19 1 Q22 -5 28 -12 M22 -7 C21 -14 37 -15 33 -9 Q30 -5 24 -5 ' +
    'M35 -4 C33 -6 28 1 31 0 Q33 0 36 -5 Q32 4 39 -4 ' +
    'C35 2 39 1 43 -5 Q39 3 45 -2 C49 -5 54 -14 51 -12 C47 -10 40 5 51 -2'
  ))
  ctx.font = 'bold 3px sans-serif'
  ctx.fillText('BFG', 44, 4)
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
  const blackPlastic = createBlackPlasticMaterial()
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

  const screwGeo = createScrewGeometry(0.0014, 0.001)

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
  // Carry the rounded shaft into the angled peghead until its end is
  // completely buried in the mahogany, including at the centreline.
  group.add(buildNeckShaft({
    yStart: 0.068,
    yEnd: NUT_Y + 0.028,
    widthAtY: neckWidthAtY,
    depthFn: (ty, y) => {
      const heel = Math.pow(1 - T.MathUtils.clamp(ty * 4.5, 0, 1), 2) * 0.028
      const shaft = T.MathUtils.lerp(0.0215, 0.0175, ty)
      return heel + T.MathUtils.lerp(shaft, 0.0138, T.MathUtils.smoothstep(y, NUT_Y - 0.10, NUT_Y))
    },
    segY: 48,
    material: mahoganyMat
  }))

  const fbGroup = buildFretboard({
    yStart: FB_END_Y,
    yEnd: NUT_Y,
    widthAtY: neckWidthAtY,
    surfaceZ: fbSurfaceZ,
    baseZ: FB_BASE_Z,
    sideBottomZ: -0.002,
    endCapW: FB_END_W,
    endCapHeight: FB_BASE_Z + 0.004,
    endCapCenterZ: (FB_BASE_Z - 0.002) * 0.5,
    material: rosewoodMat,
    frets: 22,
    fretY,
    fretMat: fretChromeMat,
    fretRadius: 0.00086,
    fretLift: 0.0006,
    fretInset: 0.0005,
    sideDotFrets: [3, 5, 7, 9, 12, 15, 17, 19, 21],
    sideDotMat: creamPlastic
  })
  group.add(fbGroup)

  // 43mm Black Nut
  const nutSeat = new T.Mesh(new RoundedBoxGeometry(NUT_W, 0.0046, 0.009, 2, 0.00035), mahoganyMat)
  nutSeat.position.set(0, NUT_Y + 0.0022, 0.0026)
  fbGroup.add(nutSeat)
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

  const headShape = openBookHead()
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
  // Match the neck's grain direction on the back and rolled edges.
  const pos = headBackGeo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    headBackGeo.attributes.uv.setXY(i, 0.5 + pos.getX(i) / 0.068, 2 * (0.94 + pos.getY(i) / 0.444))
  }
  headGroup.add(new T.Mesh(headBackGeo, mahoganyMat))

  const headDecal = createDecalMesh(0.050, 0.124, 500, 1240, drawHeadstock)
  headDecal.position.set(0, 0.093, 0.00012)
  headGroup.add(headDecal)

  // Raw truss-rod access pocket just above the nut (no cover on BFG)
  const trPocket = new T.Mesh(new RoundedBoxGeometry(0.011, 0.019, 0.0008, 2, 0.003), darkRecessMat)
  trPocket.position.set(0, 0.016, 0.0002)
  headGroup.add(trPocket)

  // 3+3 Satin-Chrome Grover Kidney-Bean Tuners
  const mHead = new T.Matrix4().compose(headGroup.position, headGroup.quaternion, headGroup.scale)
  const tunerPostWorld = []
  const buttonGeo = groverButton()
  const tunerYs = [0.061, 0.0935, 0.126]
  const tunerXs = [0.0218, 0.0225, 0.0237]
  for (let i = 0; i < 6; i++) {
    const isBass = i < 3
    const s = isBass ? -1 : 1
    const k = isBass ? i : 5 - i
    const ty = tunerYs[k]
    const tx = s * tunerXs[k]

    const tg = new T.Group()
    tg.position.set(tx, ty, 0)
    headGroup.add(tg)

    // Hex bushing + washer + string post on front
    const washer = new T.Mesh(new T.CylinderGeometry(0.0069, 0.0071, 0.0012, 32), agedChromeMat)
    washer.rotation.x = Math.PI / 2; washer.position.z = 0.0006; tg.add(washer)
    const lip = new T.Mesh(new T.TorusGeometry(0.0066, 0.00038, 6, 32), agedChromeMat)
    lip.position.z = 0.0012; tg.add(lip)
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

    // Sealed gear housing, worm shaft and collar under the kidney button.
    const rear = new T.Group()
    rear.position.z = -HEAD_THICK - 0.0052
    rear.rotation.z = s < 0 ? Math.PI : 0
    tg.add(rear)
    const housing = new T.Mesh(new T.CylinderGeometry(0.009, 0.0082, 0.011, 28), agedChromeMat)
    housing.rotation.x = Math.PI / 2
    rear.add(housing)
    const worm = new T.Mesh(new RoundedBoxGeometry(0.019, 0.008, 0.0095, 3, 0.0028), agedChromeMat)
    worm.position.set(0.002, -s * 0.0058, 0.0004)
    rear.add(worm)
    const shaft = new T.Mesh(new T.CylinderGeometry(0.0026, 0.0026, 0.009, 16), agedChromeMat)
    shaft.rotation.z = Math.PI / 2
    shaft.position.set(0.014, worm.position.y, 0)
    rear.add(shaft)
    const collar = new T.Mesh(new T.CylinderGeometry(0.0036, 0.0036, 0.0016, 20), agedChromeMat)
    collar.rotation.z = Math.PI / 2
    collar.position.set(0.0166, worm.position.y, 0)
    rear.add(collar)
    const kidney = new T.Mesh(buttonGeo, agedChromeMat)
    kidney.position.set(0.023, worm.position.y, 0)
    kidney.rotation.x = [0.3, -0.45, 0.68, -0.21, 0.58, -0.75][i]
    rear.add(kidney)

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
    p90.userData.luthierPart = 'neckPickup'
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
    hb.userData.luthierPart = 'bridgePickup'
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
    const neckBobbin = new T.Mesh(bobGeo, blackPlastic)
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
  tomGroup.userData.luthierPart = 'bridge'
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
  tailGroup.userData.luthierPart = 'tailpiece'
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
    const tx = SWITCH_X, ty = SWITCH_Y
    const tg = new T.Group()
    tg.position.set(tx, ty, topZ(tx, ty))
    tg.quaternion.copy(topSlopeQuat(tx, ty))
    group.add(tg)

    const chipTex = createCanvasTexture(256, 256, (ctx, w, h) => {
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
    lever.userData.luthierPart = 'pickup'
    lever.position.z = 0.0052
    lever.rotation.x = 0.25
    tg.add(lever)
    const bat = new T.Mesh(new T.CylinderGeometry(0.0026, 0.0015, 0.0155, 16), agedChromeMat)
    bat.rotation.x = Math.PI / 2; bat.position.z = 0.0078; lever.add(bat)
    const batTip = new T.Mesh(new T.SphereGeometry(0.0026, 14, 12), agedChromeMat)
    batTip.position.z = 0.0155; lever.add(batTip)
  }

  // 2. Three Turned Dark Wooden Knobs (Photos 2, 10, 14)
  for (const [key, kx, ky] of [['volume', 0.068, -0.180], ['bridgeVolume', 0.116, -0.158], ['tone', 0.126, -0.214]]) {
    const kg = new T.Group()
    kg.userData.luthierPart = key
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
    lever.userData.luthierPart = 'kill'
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

  const cover = partGroup(group, 'cover')
  // Classic Les Paul rear electronics cover (rounded diamond-shield behind knobs)
  const ctrlShape = new T.Shape()
  ctrlShape.moveTo(-0.040,  0.048)
  ctrlShape.quadraticCurveTo( 0.005,  0.062,  0.048,  0.036)
  ctrlShape.quadraticCurveTo( 0.062, -0.012,  0.038, -0.056)
  ctrlShape.quadraticCurveTo(-0.006, -0.066, -0.048, -0.038)
  ctrlShape.quadraticCurveTo(-0.060,  0.008, -0.040,  0.048)
  addCavityPlate(cover, {
    shape: ctrlShape, pos: [0.095, -0.196, backZ - 0.0018], bevel: 0.0004,
    material: blackPlastic, screwGeo, screwMat: agedChromeMat, screwZ: backZ - 0.0024,
    screws: [[0.060, -0.154], [0.138, -0.164], [0.130, -0.246], [0.052, -0.230]]
  })

  // Circular rear upper-bout toggle cover
  const togCover = new T.Mesh(new T.CylinderGeometry(0.028, 0.028, 0.002, 28), blackPlastic)
  togCover.rotation.x = Math.PI / 2; togCover.position.set(SWITCH_X, SWITCH_Y, backZ - 0.001)
  group.add(togCover)
  for (let k = 0; k < 3; k++) {
    const a = k * (Math.PI * 2 / 3) + 0.4
    const sc = new T.Mesh(screwGeo, agedChromeMat)
    sc.position.set(SWITCH_X + Math.cos(a) * 0.023, SWITCH_Y + Math.sin(a) * 0.023, backZ - 0.0022)
    group.add(sc)
  }

  // Side Output Jack Plate on lower treble rim (aligned to exact body spline tangent & mid-wall Z)
  {
    const rim = sampleBodyRim(LP_OUTLINE_MM, 0.149, -0.262, { rimRadius: 0.0025 })
    const jackGroup = new T.Group()
    jackGroup.position.set(rim.x, rim.y, (topZ(rim.baseX, rim.baseY) - BODY_THICK) * 0.5)
    jackGroup.rotation.set(Math.PI / 2, 0, rim.rotZ, 'ZXY')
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

  const shoulder = sampleBodyRim(LP_OUTLINE_MM, -0.068, 0.098, { outwardSignX: -1, rimRadius: 0.0022 })
  const pin = { material: agedChromeMat, capRTop: 0.0064 }
  const pinZ = -BODY_THICK * 0.56
  addStrapPin(group, { ...pin, pos: [shoulder.x, shoulder.y, pinZ], rotZ: Math.atan2(-shoulder.nx, shoulder.ny) })
  addStrapPin(group, { ...pin, pos: [0, -0.3352, pinZ], rotZ: Math.PI })

  // --------------------------------------------------------------------------
  const wires = partGroup(group, 'strings')
  // H. 6 GRADUATED STEEL STRINGS (STOPBAR -> TUNE-O-MATIC -> NUT -> 3+3 GROVERS)
  // --------------------------------------------------------------------------
  const stringRadii = [0.00066, 0.00053, 0.00042, 0.00032, 0.00024, 0.00018]
  for (let i = 0; i < 6; i++) {
    const xBridge = (i - 2.5) * saddleSpacing
    const xNut = (i - 2.5) * nutSpacing
    addStringSegments(wires, [
      new T.Vector3(xBridge, TAIL_Y, tailZ + 0.0112),
      new T.Vector3(xBridge, BRIDGE_Y + xBridge * 0.032, tomZ + 0.0158),
      new T.Vector3(xNut, NUT_Y + 0.0022, fbSurfaceZ(xNut) + 0.0024),
      tunerPostWorld[i]
    ], stringRadii[i], i < 3 ? woundStringMat : plainStringMat)
  }

  return group
}
