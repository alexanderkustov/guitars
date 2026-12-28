import { Vector3 } from 'three'

// Lift along the builder's local face normal. The neck stays attached,
// including on the neck-through Iceman. Distances are in metres.
const lift = {
  neckPickup: 0.14, bridgePickup: 0.155, bridge: 0.17,
  pickup: 0.225, source: 0.145, volume: 0.24, tone: 0.24, piezoVolume: 0.24,
  middlePickup: 0.147, tailpiece: 0.19, preamp: 0.14, cover: -0.25,
  bridgeVolume: 0.24, tone2: 0.24, eq: 0.24, blend: 0.24, kill: 0.22
}

export function createLuthierRig(slot, { initial, switches, id }, onProject) {
  const parts = {}
  const spans = []
  const handles = []
  slot.traverse(node => {
    const key = node.userData.luthierPart
    if (key) {
      parts[key] = {
        node, position: node.position.clone(), rotation: node.rotation.clone(),
        quaternion: node.quaternion.clone(), visible: node.visible
      }
      if (Object.hasOwn(initial, key)) {
        const choice = switches.find(item => item.key === key)
        handles.push({ key, node, lever: choice ? choice.options.length - 1 : 0 })
      }
    }
    if (node.userData.tremoloSpan) {
      node.updateMatrix()
      spans.push({ span: node, rest: node.matrix.clone() })
    }
  })

  const { bridge, strings, tails } = parts
  const delta = new Vector3()
  const world = new Vector3()
  const normal = new Vector3()
  const eye = new Vector3()
  const pose = { ...initial }
  const keys = Object.keys(initial)
  let target = pose

  function rockBridge(angle) {
    bridge.node.rotation.x = bridge.rotation.x + angle
    for (const { span, rest } of spans) {
      // Apply a shear in guitar coordinates before the rest transform. It
      // holds the nut fixed and follows the moving saddle.
      if (!angle) {
        span.matrixAutoUpdate = true
        span.updateMatrix()
        continue
      }
      const { saddle, nut } = span.userData.tremoloSpan
      delta.copy(saddle).sub(bridge.position).applyAxisAngle(xAxis, angle)
        .add(bridge.position).sub(saddle).divideScalar(saddle.y - nut.y)
      span.matrixAutoUpdate = false
      span.matrix.set(
        1, delta.x, 0, -nut.y * delta.x,
        0, 1 + delta.y, 0, -nut.y * delta.y,
        0, delta.z, 1, -nut.y * delta.z,
        0, 0, 0, 1
      ).multiply(rest)
      span.matrixWorldNeedsUpdate = true
    }
  }
  const xAxis = new Vector3(1, 0, 0)

  function apply() {
    const gap = pose.separation / 100
    for (const key in lift) {
      const part = parts[key]
      // Rosette sliders already travel with their preamp.
      if (part && part.node.parent !== parts.preamp?.node) {
        part.node.position.z = part.position.z + gap * lift[key]
      }
    }
    strings.node.visible = gap === 0
    if (tails) tails.node.visible = gap === 0
    for (const { key, node, lever } of handles) {
      const { rotation, position, quaternion } = parts[key]
      const change = pose[key] - initial[key]
      if (parts.preamp) {
        // Slider caps move within their own tracks on the Godin rosette.
        node.position.y = position.y + change * (key === 'shift' ? -0.002 : 0.0012)
      } else if (lever) {
        const scale = 1 + change * (initial[key] === 0 ? -2 : 2) / lever
        node.rotation.x = rotation.x * scale
        node.rotation.y = rotation.y * scale
      } else {
        // Rotate around the pot shaft, including on carved tops.
        node.quaternion.copy(quaternion)
        if (change) node.rotateZ(-change * Math.PI * 0.15)
        if (pose.voice && key === (id === 'kiesel-zeus' ? 'tone' : 'volume')) node.position.z += pose.voice * 0.005
        if (pose.boost && key === 'volume') node.position.z += pose.boost * 0.003
        if (pose.split && key === 'tone') node.position.z += pose.split * 0.003
      }
    }
    if (spans.length) rockBridge(-pose.tremolo * 0.00125)
  }

  return {
    set(state) {
      target = state
    },
    update(dt, immediate) {
      let moving = false, changed = false
      for (const key of keys) {
        const diff = target[key] - pose[key]
        if (!diff) continue
        changed = true
        const speed = key === 'separation' ? 10 : 25
        if (immediate || Math.abs(diff) < 0.001) pose[key] = target[key]
        else {
          pose[key] += diff * (1 - Math.exp(-speed * dt))
          moving = true
        }
      }
      if (changed) apply()
      return { changed, moving }
    },
    project(camera, w, h) {
      normal.set(0, 0, 1).transformDirection(strings.node.matrixWorld)
      if (parts.preamp) return // Rosette controls are too close together for individual touch targets.
      for (const handle of handles) {
        world.set(0, 0, handle.lever ? 0.014 : 0.018).applyMatrix4(handle.node.matrixWorld)
        eye.copy(camera.position).sub(world).normalize()
        world.project(camera)
        handle.x = (world.x + 1) * w / 2
        handle.y = (1 - world.y) * h / 2
        handle.visible = normal.dot(eye) > 0.22 && Math.abs(world.z) < 1 && !pose.separation
      }
      onProject(handles)
    },
    restore() {
      for (const { node, position, quaternion, visible } of Object.values(parts)) {
        node.position.copy(position)
        node.quaternion.copy(quaternion)
        node.visible = visible
      }
      for (const { span } of spans) {
        span.matrixAutoUpdate = true
        span.updateMatrix()
      }
    }
  }
}
