import test from 'node:test'
import assert from 'node:assert/strict'
import { instruments } from '../src/collection.js'
import { SKELETON_SHAPES, skeletonFamily, skeletonPaths } from '../src/viewer/skeletons.js'

test('every instrument maps to a valid guitar skeleton silhouette', () => {
  const families = new Set()
  for (const { id, shape } of instruments) {
    const family = skeletonFamily(shape)
    assert.ok(family in SKELETON_SHAPES, `${id} maps to unknown skeleton family ${family}`)
    const paths = skeletonPaths(shape)
    assert.match(paths.body, /^M.+Z$/, `${id} body silhouette should be a closed SVG path`)
    assert.match(paths.details, /^M/, `${id} details should be a non-empty SVG path`)
    families.add(family)
  }
  assert.deepEqual([...families].sort(), ['double', 'headless', 'iceman', 'nylon', 'single'])
})

test('unknown instrument shapes fall back to the default double-cutaway silhouette', () => {
  assert.equal(skeletonFamily('unknown-shape'), 'double')
  assert.equal(skeletonFamily(undefined), 'double')
  assert.deepEqual(skeletonPaths('unknown-shape'), SKELETON_SHAPES.double)
})
