import assert from 'node:assert/strict'
import test from 'node:test'
import { Euler, Matrix4, Vector3 } from 'three'
import { instruments } from '../src/collection.js'
import { cameraTargets, fitView, interpolateView } from '../src/viewer/cameraPresets.js'

const desktop = { width: 504, height: 646 }
const phone = { width: 282, height: 546 }
const targets = id => cameraTargets(id, new Matrix4(), new Vector3(), 1)

test('all eight views frame distinct targets on desktop and mobile', () => {
  for (const { id } of instruments) {
    const poses = targets(id)
    for (const rect of [desktop, phone]) {
      const frames = new Set()
      for (const key of ['front', 'rear', 'body', 'headstock', 'pickups', 'bridge', 'fretboard', 'threeQuarter']) {
        const pose = fitView(poses, key, rect, rect === phone, false)
        const { focus, pitch, yaw, roll, pixelsPerMeter } = pose
        assert.ok([...focus.toArray(), pitch, yaw, roll, pixelsPerMeter].every(Number.isFinite), id)
        assert.ok(pixelsPerMeter > 0)
        // Project the subject's corners through the builder and slot rotations.
        const rotation = new Euler(pitch, yaw, roll, 'ZXY')
        for (const x of [-pose.width / 2, pose.width / 2]) {
          for (const y of [-pose.height / 2, pose.height / 2]) {
            const corner = new Vector3(x, y, 0).applyEuler(new Euler(0.04, -0.18, 0))
              .applyEuler(rotation).multiplyScalar(pixelsPerMeter)
            assert.ok(Math.abs(corner.x) <= rect.width / 2, `${id} ${key} width`)
            assert.ok(Math.abs(corner.y) <= rect.height / 2, `${id} ${key} height`)
          }
        }
        frames.add([focus.y, pitch, yaw, pixelsPerMeter].join(','))
      }
      assert.equal(frames.size, 8, id)
    }
    assert.equal(poses.front.yaw - poses.rear.yaw, Math.PI)
    assert.ok(poses.bridge.focus.y < poses.pickups.focus.y)
    assert.ok(poses.pickups.focus.y < poses.fretboard.focus.y)
    assert.ok(poses.fretboard.focus.y < poses.headstock.focus.y)
  }
})

test('the home composition matches the static preview and removes the tilt in a lineup', () => {
  const poses = targets('ict700')
  const home = fitView(poses, 'home', desktop, false, false)
  assert.equal(home.pixelsPerMeter, desktop.height / 1.04)
  assert.equal(home.roll, -0.21)
  assert.equal(fitView(poses, 'home', phone, true, false).roll, -0.105)
  assert.equal(fitView(poses, 'home', desktop, false, true).roll, 0)
})

test('model-local targets follow the builder transform and slot pivot', () => {
  const matrix = new Matrix4().makeRotationFromEuler(new Euler(0.04, -0.18, 0))
  matrix.setPosition(0, -0.055, 0)
  const pivot = new Vector3(0.002, -0.15, 0.008)
  const rg = cameraTargets('rg550', matrix, pivot, 1)
  const pgm = cameraTargets('pgm301', matrix, pivot, 1)
  const reverse = new Vector3(0.005, 0.5925, -0.014).applyMatrix4(matrix).add(pivot)
  assert.ok(reverse.distanceTo(pgm.headstock.focus) < 1e-9)
  assert.ok(pgm.headstock.focus.x > rg.headstock.focus.x)
  assert.ok(pgm.bridge.height < rg.bridge.height)
})

test('headless clamps, rear tuners and piezo saddles have dedicated framing', () => {
  const zeus = targets('kiesel-zeus')
  assert.ok(Math.abs(zeus.headstock.focus.y - 0.495) < 0.02)
  assert.ok(zeus.headstock.height < targets('rc7x').headstock.height / 2)
  assert.ok(zeus.bridge.focus.y - zeus.bridge.height / 2 < -0.24)
  for (const [id, saddle] of [['cordoba-stage', -0.156], ['godin-acs', -0.158]]) {
    const { pickups, bridge } = targets(id)
    assert.equal(pickups.focus.y, saddle)
    assert.ok(pickups.width < bridge.width / 2)
  }
})

test('transitions follow the short rotation and widen the shot between distant parts', () => {
  const from = { focus: new Vector3(0, -0.3, 0), pitch: 0, yaw: Math.PI * 4, roll: 0, zoom: 6, distance: 1 }
  const to = { focus: new Vector3(0, 0.3, 0), pitch: 0.2, yaw: 0.4, roll: 0.1, zoom: 6, distance: 2 }
  const out = { focus: new Vector3() }
  interpolateView(from, to, 0.5, out)
  assert.ok(Math.abs(out.yaw - from.yaw - 0.2) < 1e-9)
  assert.ok(out.zoom > 0 && out.zoom < from.zoom)
  assert.equal(out.focus.y, 0)
  assert.equal(out.distance, 1.5)
  assert.equal(interpolateView(from, to, 1, out), to)
})
