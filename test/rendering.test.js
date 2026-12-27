import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createNoise2D } from '../src/lib/materials.js'
import { createQuality, pixelRatio } from '../src/viewer/quality.js'
import { createModelCache } from '../src/viewer/modelCache.js'
import { optimizeModel } from '../src/viewer/optimizeModel.js'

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
