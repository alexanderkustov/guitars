import * as T from 'three'

// Integrate a gradual change of slope into a straight arm plane. This keeps
// the reflection continuous as the surface leaves the flat center.
export function armPlane(distance, blend, slope) {
  if (distance <= 0) return 0
  if (distance >= blend) return slope * (distance - blend / 2)
  return slope * distance * distance / (2 * blend)
}

// The spline follows the flat face, in mm. The quarter-round adds radius to
// the perimeter. Keep the same samples through the roll and down the sides.
export function carvedBody(outline, { thickness, radius, drop, lift, cap = 0, backRadius = radius, detailPoints = [] }) {
  const spline = new T.CatmullRomCurve3(outline.map(([x, y]) => new T.Vector3(x, y, 0)), true)
  // Keep the rim edges shorter than the face subdivision threshold.
  spline.arcLengthDivisions = outline.length * 20
  const path = spline.getSpacedPoints(Math.ceil(spline.getLength() / 3.5))
    .slice(0, -1).map(p => new T.Vector2(p.x, p.y).multiplyScalar(0.001))
  if (T.ShapeUtils.isClockWise(path)) path.reverse()
  const n = path.length
  const outward = path.map((p, i) => {
    const t = path[(i + 1) % n].clone().sub(path[(i + n - 1) % n])
    return new T.Vector2(t.y, -t.x).normalize()
  })
  const positions = [], normals = [], indices = []
  const geo = new T.BufferGeometry()
  const faces = T.ShapeUtils.triangulateShape(path, [])
  const front = (x, y) => -drop(x, y)
  const back = (x, y) => lift(x, y) - thickness

  // Use the slope of the actual carve for lighting. Long thin triangles from
  // triangulating the horns otherwise leave radial streaks in gloss reflections.
  function vertex(x, y, z, surface, nx, ny, nz) {
    const h = 0.00025
    const dx = (surface(x + h, y) - surface(x - h, y)) / (2 * h)
    const dy = (surface(x, y + h) - surface(x, y - h)) / (2 * h)
    nx -= nz * dx
    ny -= nz * dy
    const len = Math.hypot(nx, ny, nz)
    normals.push(nx / len, ny / len, nz / len)
    positions.push(x, y, surface(x, y) + z)
    return positions.length / 3 - 1
  }

  function tessellate() {
    const triangles = []
    const pts = path.slice()
    const midpoints = new Map()
    // Bisect the longest edge until both adjacent triangles agree on every
    // split. Only the flat faces need this refinement.
    function triangle(a, b, c) {
      const ab = pts[a].distanceToSquared(pts[b])
      const bc = pts[b].distanceToSquared(pts[c])
      const ca = pts[c].distanceToSquared(pts[a])
      if (Math.max(ab, bc, ca) <= 0.011 ** 2) {
        triangles.push([a, b, c])
        return
      }
      if (bc > ab && bc >= ca) [a, b, c] = [b, c, a]
      else if (ca > ab) [a, b, c] = [c, a, b]
      const key = Math.min(a, b) + ':' + Math.max(a, b)
      let m = midpoints.get(key)
      if (m === undefined) {
        const p = pts[a].clone().lerp(pts[b], 0.5)
        m = pts.push(p) - 1
        midpoints.set(key, m)
      }
      triangle(a, m, c)
      triangle(m, b, c)
    }
    for (const [a, b, c] of faces) triangle(a, b, c)
    // Add local samples for small carved details without densifying the whole
    // body. Split the containing face before improving the shared diagonals.
    for (const point of detailPoints) {
      const cross = (a, b) => (b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x)
      for (let i = triangles.length - 1; i >= 0; i--) {
        const [a, b, c] = triangles[i]
        if (cross(pts[a], pts[b]) <= 1e-11 || cross(pts[b], pts[c]) <= 1e-11 ||
            cross(pts[c], pts[a]) <= 1e-11) continue
        const d = pts.push(point) - 1
        triangles[i] = [a, b, d]
        triangles.push([b, c, d], [c, a, d])
        break
      }
    }
    return { pts, triangles: refineTriangles(pts, triangles).flat() }
  }

  const { pts, triangles } = tessellate()
  function face(surface, sign) {
    const start = positions.length / 3
    for (const p of pts) vertex(p.x, p.y, 0, surface, 0, 0, sign)
    for (let i = 0; i < triangles.length; i++) {
      indices.push(start + triangles[sign > 0 ? i : triangles.length - 1 - i])
    }
    return start
  }

  function join(upper, lower) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      indices.push(upper + i, lower + i, lower + j, upper + i, lower + j, upper + j)
    }
  }

  function ring(surface, offset, z, sin, cos) {
    const start = positions.length / 3
    path.forEach((p, i) => {
      const { x, y } = outward[i]
      vertex(p.x + x * offset, p.y + y * offset, z, surface, sin * x, sin * y, cos)
    })
    return start
  }

  function roll(start, surface, sign, r) {
    let prev = start
    for (let j = 1; j <= 8; j++) {
      const angle = j * Math.PI / 16
      const sin = Math.sin(angle), cos = Math.cos(angle)
      const next = ring(surface, radius * sin, sign * r * (cos - 1), sin, sign * cos)
      if (sign > 0) join(prev, next)
      else join(next, prev)
      prev = next
    }
    return prev
  }

  const top = face(front, 1)
  const faceEnd = indices.length
  let side = roll(top, front, 1, radius)
  if (cap) {
    // One continuous surface, with a constant-depth maple seam on the arm cut.
    const seam = ring(front, radius, -cap, 1, 0)
    join(side, seam)
    side = seam
    geo.addGroup(0, faceEnd, 0)
    geo.addGroup(faceEnd, indices.length - faceEnd, 1)
  }
  const backStart = indices.length
  join(side, roll(face(back, -1), back, -1, backRadius))
  if (cap) geo.addGroup(backStart, indices.length - backStart, 2)

  geo.setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geo.computeBoundingBox()
  const { min, max } = geo.boundingBox
  const uv = []
  for (let i = 0; i < positions.length; i += 3) {
    uv.push((positions[i] - min.x) / (max.x - min.x), (positions[i + 1] - min.y) / (max.y - min.y))
  }
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  return geo
}

// Ear clipping leaves long fans of nearly collinear triangles on the bouts.
// Replace shared diagonals inside convex quads to improve triangle aspect ratios.
function refineTriangles(path, faces) {
  const n = path.length
  const edges = new Map()
  function register(face) {
    const [a, b, c] = face
    edges.set(a * n + b, face)
    edges.set(b * n + c, face)
    edges.set(c * n + a, face)
  }
  for (const face of faces) register(face)
  function ccw(a, b, c) {
    return (b.x - a.x) * (c.y - a.y) > (b.y - a.y) * (c.x - a.x) + 1e-9
  }
  for (let changed = true; changed;) {
    changed = false
    for (const face of faces) {
      for (let i = 0; i < 3; i++) {
        const a = face[i], b = face[(i + 1) % 3], c = face[(i + 2) % 3]
        const other = edges.get(b * n + a)
        if (!other) continue
        const d = other[(other.indexOf(a) + 1) % 3]
        if (path[c].distanceToSquared(path[d]) >= path[a].distanceToSquared(path[b])) continue
        if (!ccw(path[a], path[d], path[c]) || !ccw(path[b], path[c], path[d])) continue
        edges.delete(a * n + b)
        edges.delete(b * n + a)
        face.splice(0, 3, a, d, c)
        other.splice(0, 3, b, c, d)
        register(face)
        register(other)
        changed = true
        break
      }
    }
  }
  return faces
}
