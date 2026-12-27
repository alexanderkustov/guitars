import assert from 'node:assert/strict'
import test from 'node:test'
import { instruments } from '../src/collection.js'
import { lightingFor, STUDIO_PRESETS } from '../src/viewer/studio.js'

test('every guitar gets its own lighting adjustments without changing the preset or baking new maps', () => {
  for (const name of ['obsidian', 'eclipse', 'showroom']) {
    const preset = STUDIO_PRESETS[name]
    const baseline = lightingFor(name)
    for (const { id } of instruments) {
      const lights = lightingFor(name, id)
      assert.notDeepEqual(lights, baseline, id)
      assert.equal(lights.softboxes, preset.softboxes)
      for (const key of ['keyIntensity', 'rimIntensity', 'fillIntensity', 'envIntensity', 'exposure']) {
        assert.ok(Number.isFinite(lights[key]) && lights[key] > 0, `${id} ${key}`)
      }
      assert.ok(Number.isFinite(lights.envYaw))
      assert.equal(lights.spot > 0, name === 'eclipse')
    }
    assert.deepEqual(lightingFor(name, 'unlisted'), baseline)
    assert.equal(preset.envIntensity, baseline.envIntensity)
  }
})

test('inspection uses the same neutral illumination across finishes', () => {
  const reference = lightingFor('inspection')
  for (const { id } of instruments) assert.deepEqual(lightingFor('inspection', id), reference)
  assert.equal(reference.envYaw, 0)
  assert.equal(reference.spot, 0)
  const sources = ['keyColor', 'fillColor', 'rimColor', 'bounceColor'].map(key => reference[key])
  for (const rgb of [...sources, ...reference.softboxes.map(box => box.color)]) assert.equal(rgb, 0xffffff)
  assert.equal(reference.bgEdge.r, reference.bgEdge.g)
  assert.equal(reference.bgEdge.g, reference.bgEdge.b)
  assert.equal(reference.envBg >> 16, reference.envBg & 255)
  assert.equal((reference.envBg >> 8) & 255, reference.envBg & 255)
})
