import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { instruments } from '../src/collection.js'
import { partGroup } from '../src/lib/luthierParts.js'
import { luthierSetup, signalPath } from '../src/viewer/luthierConfig.js'
import { createLuthierRig } from '../src/viewer/luthierRig.js'

const setup = id => luthierSetup(instruments.find(entry => entry.id === id))

test('controls follow installed hardware', () => {
  assert.equal(setup('ict700').pickups.bridge.model, 'X2N')
  assert.equal(setup('ict700').initial.tremolo, undefined)
  const { initial } = setup('rc7x')
  assert.equal(initial.tone, undefined)
  assert.equal(initial.tremolo, 0)
  assert.equal(signalPath({ ...initial, volume: 0 }, setup('rc7x')).output, false)
  assert.equal(luthierSetup({ id: 'unknown' }), null)
})

test('JP7 volume pots mute independent routes and tone leaves the signal live', () => {
  const mix = { ...setup('jp7').initial, source: 1, pickup: 1, tone: 0 }
  assert.deepEqual(signalPath(mix, setup('jp7')), { neck: true, middle: false, bridge: true, piezo: true, magnetic: true, output: true })
  assert.equal(signalPath({ ...mix, volume: 0 }, setup('jp7')).magnetic, false)
  assert.equal(signalPath({ ...mix, volume: 0 }, setup('jp7')).piezo, true)
  assert.equal(signalPath({ ...mix, piezoVolume: 0 }, setup('jp7')).output, true)
  assert.equal(signalPath({ ...mix, source: 0, piezoVolume: 0 }, setup('jp7')).output, false)
})

test('the nut stays fixed as the saddle moves and the rig restores from separation', () => {
  const slot = new Group()
  const bridge = partGroup(slot, 'bridge', new Vector3(0, -0.14, 0.004))
  const strings = partGroup(slot, 'strings')
  const span = new Group()
  strings.add(span)
  const saddle = new Vector3(0.03, -0.16, 0.012)
  const nut = new Vector3(0.02, 0.49, 0.01)
  span.userData.tremoloSpan = { saddle, nut }
  const { initial } = setup('rc7x')
  const rig = createLuthierRig(slot, setup('rc7x'))
  rig.set({ ...initial, tremolo: 100 })
  rig.update(0, true)
  assert.ok(nut.clone().applyMatrix4(span.matrix).distanceTo(nut) < 1e-10)
  const moved = saddle.clone().sub(bridge.position).applyQuaternion(bridge.quaternion).add(bridge.position)
  assert.ok(moved.distanceTo(saddle) > 0.001)
  assert.ok(saddle.clone().applyMatrix4(span.matrix).distanceTo(moved) < 1e-10)
  rig.set({ ...initial, separation: 100 })
  rig.update(0, true)
  assert.equal(strings.visible, false)
  rig.restore()
  assert.equal(strings.visible, true)
  assert.equal(bridge.position.z, 0.004)
  assert.deepEqual(bridge.quaternion.toArray(), [0, 0, 0, 1])
  assert.equal(span.matrixAutoUpdate, true)
})

test('all instruments have reachable inputs and only moving bridges have a tremolo', () => {
  for (const entry of instruments) {
    const model = luthierSetup(entry)
    const { initial, inputs, switches, bridge } = model
    assert.equal('tremolo' in initial, bridge.type.endsWith('tremolo'), entry.id)
    const live = new Set()
    function visit(state, index) {
      const choice = switches[index]
      if (choice) {
        choice.options.forEach((_, i) => visit({ ...state, [choice.key]: i }, index + 1))
        return
      }
      const signal = signalPath(state, model)
      for (const key of inputs) if (signal[key]) live.add(key)
      if (state.kill) assert.equal(signal.output, false)
    }
    visit(initial, 0)
    assert.deepEqual(live, new Set(inputs), entry.id)
  }
})

test('three pickup layouts distinguish middle-only and combined positions', () => {
  for (const id of ['rg550', 'pgm301', 's1xxv', 'yjm-red', 'yjm-white']) {
    const model = setup(id)
    const paths = model.routes.map((_, pickup) => {
      const signal = signalPath({ ...model.initial, pickup }, model)
      return model.inputs.filter(key => signal[key]).join('+')
    })
    assert.deepEqual(paths, id.startsWith('yjm')
      ? ['neck', 'middle', 'bridge']
      : ['neck', 'neck+middle', 'middle', 'middle+bridge', 'bridge'])
  }
})

test('independent outputs and pickup volumes respond to their own controls', () => {
  const godin = setup('godin-acs')
  const synthOnly = signalPath({ ...godin.initial, volume: 0 }, godin)
  assert.ok(synthOnly.synth && !synthOnly.output)
  const stage = setup('cordoba-stage')
  assert.equal(signalPath({ ...stage.initial, blend: 0 }, stage).body, false)
  const bfg = setup('les-paul-bfg')
  const lead = signalPath({ ...bfg.initial, pickup: 1, volume: 0 }, bfg)
  assert.ok(lead.bridge && !lead.neck)
})
