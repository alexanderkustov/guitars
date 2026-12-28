import { partGroup } from '../lib/luthierParts.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { createScaleMetrics, buildNeckShaft, buildFretboard, addStringSegments } from '../lib/neckBuilder.js'
import { addStrapPin, addCavityPlate, addBatteryBox, createScrewGeometry } from '../lib/hardware.js'
import {
  getLacquerMicroMaps,
  getWoodPBR,
  applyFlamedChatoyanceShader,
  createBlackPlasticMaterial,
  createMetalMaterial,
  createPlasticMaterial,
  createContactShadow,
  wrapProceduralTexture
} from '../lib/materials.js'
import { traceStageOutline } from '../lib/cordobaProfile.js'
import { consumeRecipeSources } from '../lib/textureForge.js'

// Stage Edge Burst, with a flame maple veneer over spruce and a chambered
// mahogany back. Dimensions from https://cordobaguitars.com/stage/stage-edge-burst/
const TOP_THICK = 0.0045
const BODY_THICK = 0.038
const BACK_THICK = BODY_THICK - TOP_THICK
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

function createEdgeBurstTop() {
  const src = consumeRecipeSources('cordoba:edgeBurst')
  const map = wrapProceduralTexture(src.map, { srgb: true, anisotropy: 8 })
  // Match the orientation of worker ImageBitmaps in the canvas fallback.
  map.flipY = false
  return map
}

function createMahoganyTextures() {
  const src = consumeRecipeSources('cordoba:mahogany')
  return {
    map: wrapProceduralTexture(src.map, { srgb: true, repeat: true, anisotropy: 8 }),
    normalMap: wrapProceduralTexture(src.normalMap, { repeat: true, anisotropy: 8 }),
    roughnessMap: wrapProceduralTexture(src.roughnessMap, { repeat: true, anisotropy: 8 })
  }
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

// Three short, flared arches fanned around the bass shoulder.
function soundPort(cx, cy, angle) {
  const arch = new T.Path()
  arch.moveTo(-10, -8)
  arch.quadraticCurveTo(-11, 0, -8, 8)
  arch.quadraticCurveTo(0, 11, 7, 8)
  arch.lineTo(11, -9)
  arch.quadraticCurveTo(0, -12, -10, -8)
  const points = arch.getPoints(10).map(p => p.rotateAround(new T.Vector2(), angle)
    .add(new T.Vector2(cx, cy)).multiplyScalar(0.001))
  return new T.Path(points)
}

function buildStageBodyShape(withSoundholes = false) {
  const outline = new T.Shape()
  traceStageOutline(outline)
  const shape = new T.Shape(outline.getPoints(20).map(p => p.multiplyScalar(0.001)))
  if (withSoundholes) {
    shape.holes.push(soundPort(-79, 100, 0.77), soundPort(-95, 74, 0.25), soundPort(-92, 42, -0.35))
  }
  return shape
}

export function buildCordobaStage() {
  const group = new T.Group()
  group.rotation.set(0.04, -0.18, 0)
  group.position.y = -0.055

  const mahogTex = createMahoganyTextures()
  const archesTex = createCordobaArchesTexture()
  const pauFerroPBR = getWoodPBR('rosewood')
  const walnutPBR = getWoodPBR('walnut')
  const lacquerMicro = getLacquerMicroMaps()

  const goldMat = createMetalMaterial('gold')
  const chromeMat = createMetalMaterial('chrome')
  const blackPlastic = createBlackPlasticMaterial()
  const boneMat = createPlasticMaterial(0xf5ebd2, false)
  const darkChamberMat = new T.MeshStandardMaterial({ color: 0x090504, roughness: 0.92 })
  const spruceInteriorMat = new T.MeshStandardMaterial({ color: 0x7b5634, roughness: 0.85 })

  const topMat = applyFlamedChatoyanceShader(new T.MeshPhysicalMaterial({
    map: createEdgeBurstTop(),
    roughness: 0.34,
    clearcoat: 1,
    clearcoatRoughness: 0.09,
    clearcoatNormalMap: lacquerMicro.normalMap,
    clearcoatNormalScale: new T.Vector2(0.06, 0.06)
  }), 0.15)

  const bindingMat = new T.MeshPhysicalMaterial({
    color: 0x230e09, roughness: 0.28, clearcoat: 0.85, clearcoatRoughness: 0.09
  })

  // Satin-gloss Chambered Mahogany Back, Sides & Set-In Neck
  const mahoganyMat = new T.MeshPhysicalMaterial({
    map: mahogTex.map,
    normalMap: mahogTex.normalMap,
    normalScale: new T.Vector2(0.19, 0.19),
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
    color: 0xffe2cd,
    roughness: 0.58,
    clearcoat: 0.16,
    clearcoatRoughness: 0.38
  })

  // Turned Walnut / Pau Ferro Control Knobs
  const woodKnobMat = new T.MeshPhysicalMaterial({
    map: walnutPBR.map,
    normalMap: walnutPBR.normalMap,
    normalScale: new T.Vector2(0.45, 0.45),
    color: 0xfff5ed,
    roughness: 0.35,
    clearcoat: 0.70,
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

  const topBevel = 0.00175
  const topGeo = new T.ExtrudeGeometry(topShape, {
    depth: TOP_THICK - 2 * topBevel,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: topBevel,
    bevelThickness: topBevel,
    curveSegments: 1
  })
  topGeo.translate(0, 0, -TOP_THICK + topBevel)
  topGeo.computeBoundingBox()
  {
    const { min, max } = topGeo.boundingBox
    const sx = max.x - min.x, sy = max.y - min.y
    const pos = topGeo.attributes.position, uv = topGeo.attributes.uv
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - min.x) / sx, (pos.getY(i) - min.y) / sy)
    }
  }
  const topMesh = new T.Mesh(topGeo, [topMat, bindingMat])
  topMesh.castShadow = true
  topMesh.receiveShadow = true
  group.add(topMesh)

  // Cover all three ports while keeping the lining inside the curved upper bout.
  const chamberBack = new T.Mesh(new T.PlaneGeometry(0.050, 0.090), darkChamberMat)
  chamberBack.position.set(-0.087, 0.071, -TOP_THICK + 0.0002)
  group.add(chamberBack)
  // Subtle warm spruce internal acoustic brace glimpsed inside the dark chamber
  const brace = new T.Mesh(new T.BoxGeometry(0.043, 0.003, 0.001), spruceInteriorMat)
  brace.position.set(-0.093, 0.070, -TOP_THICK + 0.0005)
  brace.rotation.z = 0.12
  group.add(brace)

  // Chambered Mahogany Back & Sides (sits cleanly behind TOP_THICK so dark soundholes stay deeply recessed!)
  const backBevel = 0.002
  const backGeo = new T.ExtrudeGeometry(backShape, {
    depth: BACK_THICK - backBevel * 2,
    bevelEnabled: true,
    bevelSegments: 5,
    bevelSize: backBevel,
    bevelThickness: backBevel,
    curveSegments: 1
  })
  backGeo.translate(0, 0, -BODY_THICK + backBevel)
  backGeo.computeBoundingBox()
  {
    const { min, max } = backGeo.boundingBox
    const sx = max.x - min.x, sy = max.y - min.y
    const pos = backGeo.attributes.position, uv = backGeo.attributes.uv
    for (let i = 0; i < pos.count; i++) {
      // Run the side grain around the rim instead of stretching the back
      // texture over the body depth.
      if (i >= backGeo.groups[1].start) uv.setXY(i, -pos.getZ(i) * 4, (pos.getX(i) + pos.getY(i)) / sy)
      else uv.setXY(i, (pos.getX(i) - min.x) / sx, (pos.getY(i) - min.y) / sy)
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
    depthFn: ty => T.MathUtils.lerp(0.0175, 0.0155, ty) + Math.pow(1 - T.MathUtils.clamp(ty * 4.6, 0, 1), 2) * 0.019,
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
    segY: 128,
    bassInsetAtY: y => 0.047 * Math.pow(T.MathUtils.clamp((0.064 - y) / (0.064 - FB_END_Y), 0, 1), 0.74),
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

  // The slot ramps start just above the nut so the outer strings clear the face.
  for (const sx of [-0.0175, 0.0175]) {
    const slot = new T.Path()
    const sw = 0.0082
    slot.moveTo(sx - sw, 0.021)
    slot.bezierCurveTo(sx - sw, 0.010, sx + sw, 0.010, sx + sw, 0.021)
    slot.lineTo(sx + sw, 0.118)
    slot.bezierCurveTo(sx + sw, 0.129, sx - sw, 0.129, sx - sw, 0.118)
    slot.closePath()
    headShape.holes.push(slot)
  }

  const HEAD_THICK = 0.0185
  // Silky Pau Ferro headstock overlay (normalized UVs + subtle wood sheen -> zero specular speckle!)
  const headVeneerMat = new T.MeshPhysicalMaterial({
    map: pauFerroPBR.map,
    normalMap: pauFerroPBR.normalMap,
    normalScale: new T.Vector2(0.14, 0.14),
    color: 0xb88566,
    roughness: 0.34,
    metalness: 0.0,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18
  })
  const normalizeFaceUVs = geo => {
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
  normalizeFaceUVs(headFrontGeo)
  headGroup.add(new T.Mesh(headFrontGeo, [headVeneerMat, bindingMat]))

  const headBackGeo = new T.ExtrudeGeometry(headShape, {
    depth: HEAD_THICK - 0.0044, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.0006, bevelThickness: 0.0006
  })
  headBackGeo.translate(0, 0, -HEAD_THICK + 0.0008)
  normalizeFaceUVs(headBackGeo)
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
      const roller = new T.Mesh(new T.CylinderGeometry(0.0046, 0.0046, 0.018, 16), boneMat)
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
    const row = i < 3 ? i : 5 - i
    const rx = s * [0.020, 0.016, 0.021][row]
    const ry = rollerYs[row]
    const rz = -HEAD_THICK * 0.5
    const winding = new T.Mesh(new T.TorusGeometry(0.00495, 0.00046, 6, 24), i < 3 ? silverWoundMat : clearNylonMat)
    winding.rotation.y = Math.PI / 2
    winding.position.set(rx, ry, rz)
    headGroup.add(winding)
    rollerPositions.push(new T.Vector3(rx, ry, rz + 0.00495).applyMatrix4(mHead))
  }

  // --------------------------------------------------------------------------
  // E. PAU FERRO CLASSICAL TIE-BLOCK BRIDGE + COMPENSATED BONE SADDLE
  // --------------------------------------------------------------------------
  const bridgeGroup = new T.Group()
  bridgeGroup.userData.luthierPart = 'bridge'
  bridgeGroup.position.set(0, BRIDGE_Y, 0)
  group.add(bridgeGroup)

  const bridgeAO = createContactShadow(0.165, 0.046, 0.45)
  bridgeAO.position.set(0, -0.008, 0.0003)
  bridgeGroup.add(bridgeAO)

  // Compact swept wings with a raised tie block.
  const wings = new T.Shape()
  wings.moveTo(-0.070, 0.006)
  wings.lineTo(0.070, 0.006)
  wings.lineTo(0.075, -0.018)
  wings.quadraticCurveTo(0, -0.034, -0.075, -0.018)
  wings.closePath()
  const bridgeWings = new T.Mesh(new T.ExtrudeGeometry(wings, {
    depth: 0.004, bevelSize: 0.0007, bevelThickness: 0.0007, bevelSegments: 3
  }), pauFerroMat)
  normalizeFaceUVs(bridgeWings.geometry)
  bridgeWings.castShadow = bridgeWings.receiveShadow = true
  bridgeGroup.add(bridgeWings)
  const tieBlock = new T.Mesh(new RoundedBoxGeometry(0.082, 0.029, 0.0096, 2, 0.0012), pauFerroMat)
  tieBlock.position.set(0, -0.008, 0.0048)
  tieBlock.castShadow = true
  bridgeGroup.add(tieBlock)

  // Compensated Bone Saddle
  const saddle = new T.Mesh(new RoundedBoxGeometry(0.078, 0.0032, 0.0068, 2, 0.0007), boneMat)
  saddle.position.set(0, 0.000, 0.0094)
  saddle.castShadow = true
  bridgeGroup.add(saddle)

  // --------------------------------------------------------------------------
  // F. 3 TURNED WALNUT/PAU FERRO CONTROL KNOBS (VOLUME · EQ · BODY BLEND)
  // --------------------------------------------------------------------------
  const knobPositions = [
    ['volume', 0.096, -0.112], // Volume
    ['eq', 0.120, -0.156], // EQ
    ['blend', 0.128, -0.201]  // Body Blend
  ]
  for (const [key, kx, ky] of knobPositions) {
    const kG = new T.Group()
    kG.userData.luthierPart = key
    kG.position.set(kx, ky, 0)
    group.add(kG)

    const kAO = createContactShadow(0.032, 0.032, 0.50)
    kAO.position.z = 0.0003
    kG.add(kAO)

    const kCyl = new T.Mesh(new T.CylinderGeometry(0.0102, 0.0110, 0.0145, 28), woodKnobMat)
    kCyl.rotation.x = Math.PI / 2; kCyl.position.z = 0.0078; kCyl.castShadow = true
    kG.add(kCyl)

    const kCap = new T.Mesh(new T.CylinderGeometry(0.0096, 0.0102, 0.0018, 28), woodKnobMat)
    kCap.rotation.x = Math.PI / 2; kCap.position.z = 0.0156
    kG.add(kCap)

    // Ivory position marker dot on knob top
    const dot = new T.Mesh(new T.CylinderGeometry(0.0012, 0.0012, 0.0008, 12), boneMat)
    dot.rotation.x = Math.PI / 2; dot.position.set(0, 0.0052, 0.0166)
    kG.add(dot)
  }

  // --------------------------------------------------------------------------
  // G. BACK HARDWARE (9V FISHMAN BATTERY BOX, ELECTRONICS COVER, ENDPIN JACK)
  // --------------------------------------------------------------------------
  const backZ = -BODY_THICK - 0.0002

  // Recessed battery door and contoured electronics cover.
  addBatteryBox(group, { pos: [0, -0.172, backZ - 0.0008], w: 0.086, h: 0.051, depth: 0.0032, radius: 0.0022, material: blackPlastic })
  addBatteryBox(group, { pos: [0, -0.172, backZ - 0.0025], w: 0.066, h: 0.040, depth: 0.0015, radius: 0.002, material: darkChamberMat })
  const cover = partGroup(group, 'cover')
  const plate = new T.Shape()
  plate.moveTo(0.076, -0.083)
  plate.quadraticCurveTo(0.077, -0.062, 0.107, -0.078)
  plate.bezierCurveTo(0.148, -0.118, 0.176, -0.193, 0.139, -0.233)
  plate.quadraticCurveTo(0.114, -0.259, 0.098, -0.244)
  plate.lineTo(0.078, -0.214)
  plate.closePath()
  addCavityPlate(cover, {
    shape: plate, pos: [0, 0, backZ - 0.0014], depth: 0.0015,
    material: blackPlastic, screwGeo: tinyScrewGeo, screwMat: darkChamberMat, screwZ: backZ - 0.0020,
    screws: [[0.085, -0.082], [0.145, -0.152], [0.111, -0.239], [0.085, -0.205]]
  })

  // Gold Endpin Output Jack (bottom butt) & Gold Upper Strap Button
  const endJack = new T.Group()
  endJack.position.set(0, -0.305, -BODY_THICK * 0.5)
  endJack.rotation.z = Math.PI
  group.add(endJack)
  const jStem = new T.Mesh(new T.CylinderGeometry(0.0062, 0.0056, 0.011, 18), goldMat)
  jStem.position.y = 0.005; endJack.add(jStem)
  const jHole = new T.Mesh(new T.CylinderGeometry(0.0034, 0.0034, 0.004, 14), darkChamberMat)
  jHole.position.y = 0.0095; endJack.add(jHole)

  addStrapPin(group, {
    pos: [-0.062, 0.146, -BODY_THICK * 0.55], rotZ: 0.29, material: goldMat,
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
    const zNut = FB_BASE_Z + 0.0058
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
