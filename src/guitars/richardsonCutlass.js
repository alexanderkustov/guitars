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
  getLacquerMicroMaps,
  getKnurledMetalNormalMap,
  getPebbledPlasticMaps,
  applyFlamedChatoyanceShader,
  createBlackPlasticMaterial,
  createMetalMaterial,
  createPlasticMaterial,
  createContactShadow,
  wrapProceduralTexture,
  mulberry32
} from '../lib/materials.js'
import { consumeRecipeSources } from '../lib/textureForge.js'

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

// ============================================================================
// 1. PROCEDURAL PBR TEXTURES (generated via Worker-backed proceduralTextures)
// ============================================================================

function getRichardsonBodyTextures() {
  const src = consumeRecipeSources('richardson:body')
  return {
    burlTex: {
      map: wrapProceduralTexture(src.burlMap, { srgb: true, anisotropy: 8 }),
      normalMap: wrapProceduralTexture(src.burlNormal, { anisotropy: 8 })
    },
    backTex: {
      map: wrapProceduralTexture(src.backMap, { srgb: true, anisotropy: 8 }),
      normalMap: wrapProceduralTexture(src.backNormal, { anisotropy: 8 })
    }
  }
}

function getRoastedFlamedMapleTextures(recipeKey) {
  const src = consumeRecipeSources(recipeKey)
  return {
    map: wrapProceduralTexture(src.map, { srgb: true, repeat: true, anisotropy: 8 }),
    normalMap: wrapProceduralTexture(src.normalMap, { repeat: true, anisotropy: 8 })
  }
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

  const { burlTex, backTex } = getRichardsonBodyTextures()
  const roastedBoardTex = getRoastedFlamedMapleTextures('richardson:roastedBoard')
  const roastedNeckTex = getRoastedFlamedMapleTextures('richardson:roastedNeck')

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
