import test from 'node:test'
import assert from 'node:assert/strict'
import { instruments } from '../src/collection.js'
import {
  INSTRUMENT_RECIPES,
  RECIPES,
  SHARED_RECIPE_KEYS,
  createNoise2D,
  heightDataToNormalRGBA,
  mulberry32
} from '../src/lib/proceduralTextures.js'
import { prewarmInstrumentTextures } from '../src/lib/textureForge.js'

test('every instrument maps only to registered procedural texture recipes', () => {
  for (const instrument of instruments) {
    const keys = INSTRUMENT_RECIPES[instrument.id]
    assert.ok(Array.isArray(keys) && keys.length > 0, `Missing recipe list for ${instrument.id}`)
    for (const key of keys) {
      assert.equal(typeof RECIPES[key], 'function', `Unknown recipe "${key}" for ${instrument.id}`)
    }
  }
  for (const key of SHARED_RECIPE_KEYS) {
    assert.equal(typeof RECIPES[key], 'function', `Unknown shared recipe "${key}"`)
  }
})

test('procedural noise and Sobel normal helpers are deterministic', () => {
  const r1 = mulberry32(42)
  const r2 = mulberry32(42)
  for (let i = 0; i < 10; i++) assert.equal(r1(), r2())

  const n1 = createNoise2D(1337, 16)
  const n2 = createNoise2D(1337, 16)
  assert.equal(n1(0.25, 0.75, 4), n2(0.25, 0.75, 4))

  // Flat grayscale heightfield must produce neutral tangent-space normal (128, 128, 255, 255)
  const w = 4, h = 4
  const flat = new Uint8ClampedArray(w * h * 4).fill(128)
  const norm = heightDataToNormalRGBA(flat, w, h, 2.0, true)
  for (let i = 0; i < norm.length; i += 4) {
    assert.equal(norm[i], 128)
    assert.equal(norm[i + 1], 128)
    assert.equal(norm[i + 2], 255)
    assert.equal(norm[i + 3], 255)
  }
})

test('prewarmInstrumentTextures resolves cleanly when Worker is unavailable in Node', async () => {
  await assert.doesNotReject(() => prewarmInstrumentTextures('richardson-cutlass-6'))
  await assert.doesNotReject(() => prewarmInstrumentTextures('unknown-id'))
})
