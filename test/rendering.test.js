import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createNoise2D } from '../src/lib/materials.js'
import { createQuality, pixelRatio } from '../src/viewer/quality.js'
import { createModelCache } from '../src/viewer/modelCache.js'
import { optimizeModel } from '../src/viewer/optimizeModel.js'
import { rgBody, tiltHeelLift } from '../src/lib/rgBody.js'
import { traceStageOutline } from '../src/lib/cordobaProfile.js'

test('Stage Edge Burst outline fits the body and both bouts including the edge roll', () => {
  const outline = new T.Shape()
  traceStageOutline(outline)
  const points = outline.getPoints(100)
  const bounds = new T.Box2().setFromPoints(points)
  const upper = new T.Box2().setFromPoints(points.filter(p => p.y > 0))
  const waist = new T.Box2().setFromPoints(points.filter(p => Math.abs(p.y + 22) < 0.1))
  const width = box => Math.round(box.max.x - box.min.x + 2 * 2)
  assert.equal(width(upper), 270)
  assert.equal(width(waist), 226)
  assert.equal(width(bounds), 352)
  assert.equal(bounds.max.y - bounds.min.y + 2 * 1.75, 457)
})

test('RG550 heel supports the tilted plate and rolls smoothly into the back', () => {
  const body = new T.Mesh(rgBody(0.044, false))
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, 0, 1))
  function rearLift(x, y) {
    ray.ray.origin.set(x, y, -0.1)
    const hit = ray.intersectObject(body)[0]
    assert.ok(hit, `missing body under hardware at ${x}, ${y}`)
    return hit.point.z + 0.044
  }
  for (const x of [-0.019, 0.019]) {
    for (const y of [0.044, 0.096]) {
      assert.ok(Math.abs(rearLift(x, y) - tiltHeelLift(x, y)) < 0.0001)
    }
  }
  const heights = [0, 0.010, 0.020, 0.030, 0.040, 0.050].map(y => rearLift(0, y))
  const rises = heights.slice(1).map((height, i) => height - heights[i])
  assert.ok(rises[0] > 0 && rises[0] < rises[1] && rises[1] < rises[2])
  // The centerline finishes curving 25 mm above the origin.
  assert.ok(Math.abs(rises[3] - rises[4]) < 0.0001)
  for (const x of [-0.0165, 0.0165]) {
    assert.ok(rearLift(x, -0.095) > 0.006, 'clearance behind each spring')
  }
})

test('sustained misses lower quality, recovery is slower and respects the device ceiling', () => {
  for (const compact of [true, false]) {
    const quality = createQuality(compact)
    const initial = quality.tier
    const feed = (n, ms) => { for (let i = 0; i < n; i++) quality.sample(ms) }
    feed(1, 500)
    feed(29, 16)
    assert.equal(quality.tier, initial)
    feed(60, 33)
    assert.equal(quality.tier.samples, 0)
    feed(179, 16)
    assert.equal(quality.tier.name, 'low')
    feed(181, 16)
    assert.equal(quality.tier, initial)
    assert.equal(initial.name, compact ? 'medium' : 'high')
  }
})

test('pixel density is bounded by device and physical area', () => {
  const { tier } = createQuality(false)
  assert.equal(pixelRatio(tier, 800, 600, 1), 1)
  assert.equal(pixelRatio(tier, 800, 600, 3), 2)
  const ratio = pixelRatio(tier, 3840, 2160, 2)
  assert.ok(3840 * 2160 * ratio ** 2 <= tier.pixels + 1)
})

test('eviction protects active slots, counts shared maps once and drops stale promises', () => {
  const cache = createModelCache(2)
  const scene = new T.Scene()
  const map = new T.Texture({ width: 32, height: 12 })
  const mat = new T.MeshBasicMaterial({ map })
  const build = () => ({ slot: new T.Mesh(new T.BoxGeometry(), [mat]), slotPromise: Promise.resolve() })
  const a = build(), b = build(), c = build()
  let released = 0
  for (const item of [mat, map, b.slot.geometry]) item.addEventListener('dispose', () => released++)
  scene.add(a.slot)
  for (const entry of [a, b, c]) cache.touch(entry)
  cache.trim()
  assert.equal(b.slotPromise, null)
  assert.equal(b.slot, null)
  assert.equal(released, 1)
  assert.equal(cache.stats().textureBytes, 2048)
  assert.equal(cache.stats().cached, 2)
  scene.remove(a.slot)
  cache.touch(a)
  cache.touch({ slot: new T.Group() })
  cache.trim()
  assert.equal(c.slot, null)
  cache.touch({ slot: new T.Group() })
  cache.trim()
  assert.equal(released, 3)
  assert.equal(cache.stats().geometryBytes, 0)
})

test('batched single-material cylinders preserve caps, child hardware and draw ranges', () => {
  const group = new T.Group()
  const mat = new T.MeshStandardMaterial()
  const cylinder = () => new T.Mesh(new T.CylinderGeometry(), mat)
  const a = cylinder(), b = cylinder(), parent = cylinder(), partial = cylinder()
  parent.add(new T.Group())
  partial.geometry.setDrawRange(0, 6)
  group.add(a, b, parent, partial)
  optimizeModel(group)
  assert.equal(group.children.length, 3)
  assert.equal(parent.parent, group)
  assert.equal(partial.parent, group)
  assert.equal(group.children.at(-1).geometry.index.count, a.geometry.index.count * 2)
})

test('wood grain noise wraps across negative cells and the tile seam', () => {
  for (const grid of [12, 16, 24, 48]) {
    const noise = createNoise2D(51011, grid)
    assert.equal(noise(-0.125, -0.25), noise(0.875, 0.75))
    assert.equal(noise(0, 1), noise(1, 0))
    assert.ok(Number.isFinite(noise(-1.15, 0.33)))
  }
})
