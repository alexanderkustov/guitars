import { Vector3 } from 'three'

// Lift along the builder's local face normal. The neck stays attached,
// including on the neck-through Iceman. Distances are in metres.
const lift = {
  neckPickup: 0.155, bridgePickup: 0.18, bridge: 0.215,
  pickup: 0.105, source: 0.105, volume: 0.15, tone: 0.15, piezoVolume: 0.15,
  cover: -0.205
}

export function createLuthierRig(slot, initial, onProject) {
  const parts = {}
  const spans = []
  const handles = []
  slot.traverse(node => {
    const key = node.userData.luthierPart
    if (key) {
      parts[key] = { node, position: node.position.clone(), rotation: node.rotation.clone() }
      if (Object.hasOwn(initial, key)) {
        handles.push({ key, node, lever: key === 'pickup' || key === 'source' })
      }
    }
    if (node.userData.tremoloSpan) spans.push(node)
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
    for (const span of spans) {
      // Each tube was built directly in guitar coordinates. A linear shear
      // along its length holds the nut fixed and follows its own saddle.
      const { saddle, nut } = span.userData.tremoloSpan
      delta.copy(saddle).sub(bridge.position).applyAxisAngle(xAxis, angle)
        .add(bridge.position).sub(saddle).divideScalar(saddle.y - nut.y)
      span.matrixAutoUpdate = false
      span.matrix.set(
        1, delta.x, 0, -nut.y * delta.x,
        0, 1 + delta.y, 0, -nut.y * delta.y,
        0, delta.z, 1, -nut.y * delta.z,
        0, 0, 0, 1
      )
      span.matrixWorldNeedsUpdate = true
    }
  }
  const xAxis = new Vector3(1, 0, 0)

  function apply() {
    const gap = pose.separation / 100
    for (const key in lift) {
      const part = parts[key]
      if (part) part.node.position.z = part.position.z + gap * lift[key]
    }
    strings.node.visible = gap === 0
    if (tails) tails.node.visible = gap === 0
    for (const { key, node, lever } of handles) {
      const rest = parts[key].rotation
      if (lever) {
        node.rotation.x = rest.x * (pose[key] - 1)
        node.rotation.y = rest.y * (pose[key] - 1)
      } else {
        node.rotation.z = rest.z + (10 - pose[key]) * Math.PI * 0.15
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
      for (const { node, position, rotation } of Object.values(parts)) {
        node.position.copy(position)
        node.rotation.copy(rotation)
        node.visible = true
      }
      for (const span of spans) {
        span.matrixAutoUpdate = true
        span.updateMatrix()
      }
    }
  }
}
