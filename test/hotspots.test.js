import assert from 'node:assert/strict'
import test from 'node:test'
import { Euler, Matrix4, Vector3 } from 'three'
import { instruments } from '../src/collection.js'
import { cameraTargets, fitView, hotspotAnchors } from '../src/viewer/cameraPresets.js'
import {
  HOTSPOT_ORDER,
  HOTSPOT_VIEWS,
  hotspotConfig,
  hotspotLabel,
  hotspotSpec
} from '../src/viewer/hotspots.js'

const byId = Object.fromEntries(instruments.map(entry => [entry.id, entry]))
const desktop = { width: 504, height: 646 }
const phone = { width: 282, height: 546 }

test('every guitar defines all six component anchors with clear 3D separation', () => {
  assert.deepEqual([...HOTSPOT_ORDER].sort(), ['body', 'bridge', 'controls', 'neck', 'pickups', 'tuners'])
  for (const { id } of instruments) {
    const { anchors, controlsBox } = hotspotConfig(id)
    assert.equal(controlsBox.length, 5, `${id} controlsBox`)
    assert.ok(controlsBox.every(Number.isFinite), `${id} controlsBox finite`)
    assert.ok(controlsBox[3] > 0 && controlsBox[4] > 0, `${id} controlsBox size`)
    const pts = HOTSPOT_ORDER.map(key => {
      const coords = anchors[key]
      assert.equal(coords?.length, 3, `${id} ${key} coords`)
      assert.ok(coords.every(Number.isFinite), `${id} ${key} finite`)
      return [key, new Vector3(...coords)]
    })
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const dist = pts[i][1].distanceTo(pts[j][1])
        assert.ok(dist >= 70, `${id} ${pts[i][0]} and ${pts[j][0]} too close (${dist.toFixed(1)}mm)`)
      }
    }
  }
})

test('anchors match model-specific hardware layouts across electric, headless and nylon guitars', () => {
  // Reverse headstocks mount tuners on the treble (+X) side.
  for (const id of ['ict700', 'pgm301']) {
    assert.ok(hotspotConfig(id).anchors.tuners[0] > 0, `${id} reverse tuners`)
  }
  for (const id of ['lhm1', 'rg550', 's1xxv', 'rg752m', 'les-paul-bfg', 'rc7x', 'jp7']) {
    assert.ok(hotspotConfig(id).anchors.tuners[0] < 0, `${id} bass-side tuners`)
  }
  // Headless Kiesel Zeus puts its tuners at the tail end of the bridge.
  const zeus = hotspotConfig('kiesel-zeus')
  assert.ok(zeus.anchors.tuners[1] < zeus.anchors.bridge[1] - 60)
  assert.equal(hotspotLabel(byId['kiesel-zeus'], 'tuners'), 'Headless tuners')
  const zeusTargets = cameraTargets('kiesel-zeus', new Matrix4(), new Vector3(), 1)
  assert.ok(zeusTargets.tuners.focus.y < 0)
  assert.ok(zeusTargets.headstock.focus.y > 0.4)

  // Godin places its RMC control rosette on the upper bass bout.
  const godin = hotspotConfig('godin-acs')
  assert.ok(godin.anchors.controls[0] < -60 && godin.anchors.controls[1] > 50)
  assert.ok(godin.anchors.body[0] > 60)
  assert.equal(hotspotLabel(byId['godin-acs'], 'pickups'), 'Piezo saddles')
  assert.equal(hotspotLabel(byId['cordoba-stage'], 'pickups'), 'Piezo & sensors')
})

test('every hotspot maps to a valid camera target on desktop and mobile', () => {
  for (const { id } of instruments) {
    const poses = cameraTargets(id, new Matrix4(), new Vector3(), 1)
    for (const key of HOTSPOT_ORDER) {
      const viewName = HOTSPOT_VIEWS[key]
      assert.ok(poses[viewName], `${id} missing target for ${key} -> ${viewName}`)
      for (const rect of [desktop, phone]) {
        const pose = fitView(poses, viewName, rect, rect === phone, false)
        assert.ok([...pose.focus.toArray(), pose.pitch, pose.yaw, pose.roll, pose.pixelsPerMeter].every(Number.isFinite))
        assert.ok(pose.pixelsPerMeter > 0)
      }
    }
  }
})

test('hotspot specifications cover every guitar and component without missing or malformed text', () => {
  for (const entry of instruments) {
    for (const key of HOTSPOT_ORDER) {
      const spec = hotspotSpec(entry, key)
      assert.equal(spec.key, key)
      assert.ok(spec.label.length > 0, `${entry.id} ${key} label`)
      assert.ok(spec.title.length > 0, `${entry.id} ${key} title`)
      assert.ok(spec.rows.length >= 2, `${entry.id} ${key} rows (${spec.rows.length})`)
      const text = [spec.label, spec.title, ...spec.rows.flat()].join(' ')
      assert.doesNotMatch(text, /\b(null|undefined)\b|\[object Object\]/, `${entry.id} ${key} clean text`)
    }
  }
  const ictPickups = hotspotSpec(byId.ict700, 'pickups')
  const ictBridgeRow = Object.fromEntries(ictPickups.rows).Bridge
  assert.match(ictBridgeRow, /DiMarzio X2N/)
  assert.match(ictBridgeRow, /D Activator Bridge/)

  const s1Pickups = hotspotSpec(byId.s1xxv, 'pickups')
  assert.match(Object.fromEntries(s1Pickups.rows).Neck, /Bare Knuckle Holy Diver/)
  assert.match(Object.fromEntries(s1Pickups.rows).Neck, /Ibanez INF1/)

  const rg550Body = Object.fromEntries(hotspotSpec(byId.rg550, 'body').rows)
  assert.equal(rg550Body['Origin & era'], 'Made in Japan · 2007 · 1987 reissue')
  const rg550Pickups = Object.fromEntries(hotspotSpec(byId.rg550, 'pickups').rows)
  assert.equal(rg550Pickups.Neck, 'Ibanez V1')
  assert.equal(rg550Pickups.Middle, 'Ibanez S1')
  assert.equal(rg550Pickups.Bridge, 'Ibanez V2')
})

test('hotspot anchors follow the builder transform and slot pivot, and tolerate unknown IDs', () => {
  const matrix = new Matrix4().makeRotationFromEuler(new Euler(0.04, -0.18, 0))
  matrix.setPosition(0, -0.055, 0)
  const pivot = new Vector3(0.002, -0.15, 0.008)
  const resolved = hotspotAnchors('pgm301', matrix, pivot)
  assert.equal(resolved.points.length, HOTSPOT_ORDER.length)
  const controls = resolved.points.find(p => p.key === 'controls')
  const expected = new Vector3(0.11, -0.182, 0.012).applyMatrix4(matrix).add(pivot)
  assert.ok(controls.position.distanceTo(expected) < 1e-9)
  assert.equal(resolved.points.find(p => p.key === 'tuners').doubleSided, true)
  assert.equal(controls.doubleSided, false)

  const fallback = hotspotAnchors('unlisted-prototype', matrix, pivot)
  assert.equal(fallback.points.length, HOTSPOT_ORDER.length)
})
