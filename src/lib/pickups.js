import * as T from 'three'

// Exposed coils and Strat-style covers only. Dimensions in metres.
export function pickupCapsule(width, height) {
  const offset = (width - height) / 2
  const shape = new T.Shape()
  shape.absarc(offset, 0, height / 2, -Math.PI / 2, Math.PI / 2, false)
  shape.absarc(-offset, 0, height / 2, Math.PI / 2, 3 * Math.PI / 2, false)
  shape.closePath()
  return shape
}

// Separate the full semicircular end profile from the small edge bevel.
export function bobbinGeometry(width, height, depth) {
  const bevel = 0.0006
  const core = depth - 2 * bevel
  const shape = pickupCapsule(width - 2 * bevel, height - 2 * bevel)
  return new T.ExtrudeGeometry(shape, {
    depth: core, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3
  }).translate(0, 0, -core / 2)
}
