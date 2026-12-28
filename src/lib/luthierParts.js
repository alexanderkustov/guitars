import { Group } from 'three'

// Moving assemblies keep their own local coordinate system during batching.
// The builder supplies the pivot and the untouched pose is the reset position.
export function partGroup(parent, name, position) {
  const group = new Group()
  group.userData.luthierPart = name
  if (position) group.position.copy(position)
  parent.add(group)
  return group
}

// Retain the builder's resting blade angle and pivot only the shaft and tip.
export function addSelector(parent, shaft, tip, angle, height = 0) {
  const lever = partGroup(parent, 'pickup')
  lever.position.z = height
  lever.rotation.x = angle
  lever.attach(shaft)
  lever.attach(tip)
}

// Deck coordinates are relative to the bridge centre. String waypoints and
// some builders' saddles use guitar coordinates instead.
export function tremoloParts(parent, deck, y, z) {
  const mounts = new Group()
  mounts.position.copy(deck.position)
  parent.add(mounts)
  const pivot = partGroup(parent, 'bridge', deck.position)
  pivot.position.y += y
  pivot.position.z += z
  deck.position.sub(pivot.position)
  pivot.add(deck)
  const hardware = new Group()
  hardware.position.copy(pivot.position).negate()
  pivot.add(hardware)
  const tails = partGroup(hardware, 'tails')
  const wires = partGroup(parent, 'strings')

  function segment(mesh, a, b, saddle) {
    if (a === saddle) mesh.userData.tremoloSpan = { saddle, nut: b }
    const owner = b === saddle ? tails : wires
    owner.add(mesh)
  }
  return { mounts, hardware, wires, segment }
}
