import * as T from 'three'

// Shared fretboard, neck shaft, fret wire, inlay dot, and string primitives
// (dimensions in metres, +Y toward headstock, +Z toward strings).

export function createScaleMetrics({
  scale,
  bridgeY,
  nutW,
  fbEndW,
  frets,
  fbEndMargin = 0.007,
  radius,
  fbBaseZ,
  fbCrown
}) {
  const nutY = bridgeY + scale
  const fretY = n => nutY - scale * (1 - Math.pow(2, -n / 12))
  const fbEndY = fretY(frets) - fbEndMargin
  const neckWidthAtY = y => {
    const t = T.MathUtils.clamp((nutY - y) / (nutY - fbEndY), 0, 1)
    return T.MathUtils.lerp(nutW, fbEndW, t)
  }
  const fbSurfaceZ = x => {
    const drop = radius - Math.sqrt(Math.max(0.0001, radius * radius - x * x))
    return fbBaseZ + fbCrown - drop
  }
  return { scale, bridgeY, nutY, fbEndY, fretY, neckWidthAtY, fbSurfaceZ }
}

export function buildNeckShaft({
  yStart,
  yEnd,
  widthAtY,
  depthFn,
  material,
  segY = 30,
  segU = 18,
  uvScaleY = 2.0,
  profileExp = 0.78,
  castShadow = true,
  receiveShadow = false
}) {
  const positions = []
  const uvs = []
  const indices = []
  for (let j = 0; j <= segY; j++) {
    const ty = j / segY
    const y = T.MathUtils.lerp(yStart, yEnd, ty)
    const halfW = widthAtY(y) * 0.5
    const depth = depthFn(ty, y)
    for (let i = 0; i <= segU; i++) {
      const u = i / segU
      const theta = Math.PI * u
      positions.push(-Math.cos(theta) * halfW, y, -Math.pow(Math.sin(theta), profileExp) * depth)
      uvs.push(u, ty * uvScaleY)
    }
  }
  const stride = segU + 1
  for (let j = 0; j < segY; j++) {
    for (let i = 0; i < segU; i++) {
      const a = j * stride + i
      const b = a + 1
      const c = a + stride
      const d = c + 1
      indices.push(a, c, b, b, c, d)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, material)
  mesh.castShadow = castShadow
  mesh.receiveShadow = receiveShadow
  return mesh
}

export function buildFretboard({
  yStart,
  yEnd,
  widthAtY,
  surfaceZ,
  baseZ,
  bassInsetAtY = null,
  sideBottomZ = 0,
  endCapW,
  endCapDepth = 0.0022,
  endCapHeight = baseZ + 0.0014 - sideBottomZ,
  endCapCenterZ = (baseZ + 0.0014 + sideBottomZ) * 0.5,
  material,
  segX = 16,
  segY = 24,
  uvScaleY = 2.2,
  frets = 24,
  fretY,
  fretMat,
  fretRadius = 0.00084,
  fretLift = 0.00058,
  fretInset = 0.00055,
  fretSamples = 10,
  dotFrets = [],
  dotMat = null,
  dotRadius = 0.0026,
  dotPositions = null,
  sideDotFrets = [],
  sideDotMat = dotMat,
  sideDotRadius = 0.001,
  sideDotZ = baseZ * 0.56,
  sideDotDoubleSpacing = 0.0028
}) {
  const fbGroup = new T.Group()
  // Some cutaway boards taper to partial frets on the treble side.
  const inset = y => bassInsetAtY?.(y) ?? 0

  // Radiused playing surface
  const fbPos = []
  const fbUV = []
  const fbIdx = []
  for (let j = 0; j <= segY; j++) {
    const ty = j / segY
    const y = T.MathUtils.lerp(yStart, yEnd, ty)
    const halfW = widthAtY(y) * 0.5
    const left = -halfW + inset(y)
    for (let i = 0; i <= segX; i++) {
      const u = i / segX
      const x = T.MathUtils.lerp(left, halfW, u)
      fbPos.push(x, y, surfaceZ(x))
      fbUV.push(bassInsetAtY ? (x + halfW) / (2 * halfW) : u, ty * uvScaleY)
    }
  }
  const stride = segX + 1
  for (let j = 0; j < segY; j++) {
    for (let i = 0; i < segX; i++) {
      const a = j * stride + i
      const b = a + 1
      const c = a + stride
      const d = c + 1
      fbIdx.push(a, b, c, b, d, c)
    }
  }
  const fbGeo = new T.BufferGeometry()
  fbGeo.setAttribute('position', new T.Float32BufferAttribute(fbPos, 3))
  fbGeo.setAttribute('uv', new T.Float32BufferAttribute(fbUV, 2))
  fbGeo.setIndex(fbIdx)
  fbGeo.computeVertexNormals()
  const fbMesh = new T.Mesh(fbGeo, material)
  fbMesh.receiveShadow = true
  fbGroup.add(fbMesh)

  // Tapered fretboard side walls
  for (const s of [-1, 1]) {
    const sPos = [], indices = []
    const segments = s < 0 && bassInsetAtY ? segY : 1
    for (let i = 0; i <= segments; i++) {
      const y = T.MathUtils.lerp(yStart, yEnd, i / segments)
      const x = s * widthAtY(y) * 0.5 + (s < 0 ? inset(y) : 0)
      sPos.push(x, y, surfaceZ(x), x, y, sideBottomZ)
      if (i === segments) break
      const a = i * 2
      if (s > 0) indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      else indices.push(a + 1, a, a + 2, a + 3, a + 1, a + 2)
    }
    const sGeo = new T.BufferGeometry()
    sGeo.setAttribute('position', new T.Float32BufferAttribute(sPos, 3))
    sGeo.setIndex(indices)
    sGeo.computeVertexNormals()
    fbGroup.add(new T.Mesh(sGeo, material))
  }

  // Body-end cap
  const trim = inset(yStart)
  const fbCap = new T.Mesh(new T.BoxGeometry((endCapW ?? widthAtY(yStart)) - trim, endCapDepth, endCapHeight), material)
  fbCap.position.set(trim / 2, yStart, endCapCenterZ)
  fbGroup.add(fbCap)

  // Curved fret wires + optional face and side dots
  const dotSet = new Set(dotFrets)
  const sideSet = new Set(sideDotFrets)
  const dotGeo = dotSet.size && dotMat
    ? new T.CylinderGeometry(dotRadius, dotRadius, 0.00048, 18).rotateX(Math.PI / 2)
    : null
  const sdGeo = sideSet.size && sideDotMat
    ? new T.CylinderGeometry(sideDotRadius, sideDotRadius, 0.0006, 12).rotateZ(Math.PI / 2)
    : null

  for (let n = 1; n <= frets; n++) {
    const fy = fretY(n)
    const halfW = widthAtY(fy) * 0.5 - fretInset
    const left = -halfW + inset(fy)
    const pts = []
    for (let k = 0; k <= fretSamples; k++) {
      const x = T.MathUtils.lerp(left, halfW, k / fretSamples)
      pts.push(new T.Vector3(x, fy, surfaceZ(x) + fretLift))
    }
    fbGroup.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), fretSamples + 2, fretRadius, 8, false), fretMat))

    const yMid = (fretY(n - 1) + fy) * 0.5
    const wMid = widthAtY(yMid)

    if (dotGeo && dotSet.has(n)) {
      const xs = dotPositions ? dotPositions(n, wMid) : (n % 12 === 0 ? [-0.0115, 0.0115] : [0])
      for (const dx of xs) {
        const dot = new T.Mesh(dotGeo, dotMat)
        dot.position.set(dx, yMid, surfaceZ(dx) + 0.00009)
        fbGroup.add(dot)
      }
    }

    if (sdGeo && sideSet.has(n)) {
      const xEdge = -wMid * 0.5 - 0.0002
      for (const dy of n % 12 === 0 ? [-sideDotDoubleSpacing, sideDotDoubleSpacing] : [0]) {
        const sd = new T.Mesh(sdGeo, sideDotMat)
        sd.position.set(xEdge, yMid + dy, sideDotZ)
        fbGroup.add(sd)
      }
    }
  }

  return fbGroup
}

export function addStringSegments(parent, waypoints, radius, material, segment) {
  for (let j = 1; j < waypoints.length; j++) {
    const a = waypoints[j - 1]
    const b = waypoints[j]
    const dir = new T.Vector3().subVectors(b, a)
    const len = dir.length()
    if (len < 1e-6) continue
    const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, len, 8, 1), material)
    mesh.position.copy(a).addScaledVector(dir, 0.5)
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize())
    if (segment) segment(mesh, a, b, waypoints[1])
    else parent.add(mesh)
  }
}
